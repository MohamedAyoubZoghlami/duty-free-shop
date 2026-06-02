'use strict';
const crypto = require('crypto');
const db = require('../config/database');
const config = require('../config');
const { verifyFlight } = require('../services/flightService');

const Reservation = {
  /**
   * Paginated list — single query, no N+1.
   * If adminView=true returns all reservations; otherwise filters by userId.
   */
  async findAll({ userId, status, search, page = 1, limit = 10, adminView = false } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (!adminView && userId) {
      where += ' AND r.user_id = ?';
      params.push(userId);
    }
    if (status) {
      where += ' AND r.status = ?';
      params.push(status);
    }
    if (search) {
      where += ' AND (u.name LIKE ? OR u.email LIKE ? OR r.flight_number LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) AS total FROM reservations r JOIN users u ON r.user_id = u.id ${where}`,
      params
    );

    const [rows] = await db.execute(
      `SELECT r.id, r.user_id, r.reservation_date, r.status, r.total_amount,
              r.pickup_window_start, r.pickup_window_end, r.payment_status,
              r.qr_code_token, r.expires_at, r.created_at,
              u.name AS user_name, u.email AS user_email, u.phone_number,
              r.flight_number, r.departure_date, r.departure_time, r.flight_direction, r.flight_destination
       FROM reservations r
       JOIN users u ON r.user_id = u.id
       ${where}
       ORDER BY r.reservation_date DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    // Load all items for this page in one query (no JSON_ARRAYAGG — MariaDB 10.4 compat)
    const ids = rows.map((r) => r.id);
    let itemsMap = {};
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      const [itemRows] = await db.execute(
        `SELECT ri.id, ri.reservation_id, ri.product_id, ri.quantity, ri.unit_price,
                p.name AS product_name
         FROM reservation_items ri
         JOIN products p ON ri.product_id = p.id
         WHERE ri.reservation_id IN (${placeholders})
         ORDER BY ri.id`,
        ids
      );
      for (const item of itemRows) {
        if (!itemsMap[item.reservation_id]) itemsMap[item.reservation_id] = [];
        itemsMap[item.reservation_id].push(item);
      }
    }

    const reservations = rows.map((row) => ({ ...row, items: itemsMap[row.id] || [] }));
    return { reservations, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async findById(id) {
    const [rows] = await db.execute(
      `SELECT r.*,
              u.name AS user_name, u.email AS user_email, u.phone_number,
              r.flight_number, r.departure_date, r.departure_time, r.flight_direction, r.flight_destination,
              u.passport_number, u.nationality, u.date_of_birth,
              pp.name AS counter_name, pp.location_description AS counter_location
       FROM reservations r
       JOIN users u ON r.user_id = u.id
       LEFT JOIN pickup_points pp ON r.counter_id = pp.id
       WHERE r.id = ?`,
      [id]
    );
    const reservation = rows[0];
    if (!reservation) return null;

    const [items] = await db.execute(
      `SELECT ri.id, ri.product_id, ri.quantity, ri.unit_price,
              p.name AS product_name, p.image, p.sku, p.age_restricted, p.alcohol_volume_ml, p.category_id,
              c.name AS category_name
       FROM reservation_items ri
       JOIN products p ON ri.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       WHERE ri.reservation_id = ?
       ORDER BY ri.id`,
      [id]
    );
    reservation.items = items;
    return reservation;
  },

  async findByQrToken(token) {
    const [rows] = await db.execute('SELECT id FROM reservations WHERE qr_code_token = ?', [token]);
    if (!rows[0]) return null;
    return Reservation.findById(rows[0].id);
  },

  /**
   * Create reservation with items inside a transaction.
   * Validates: departure date, stock, age restriction, duty-free limits.
   */
  async create({ userId, items, notes, counterId, flightNumber, departureDate, departureTime, flightDirection, destination }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // Validate departure date (from checkout form) and load user for age check
      const [[user]] = await connection.execute(
        'SELECT date_of_birth FROM users WHERE id = ?',
        [userId]
      );
      if (departureDate) {
        const dept = new Date(departureDate + 'T00:00:00');
        if (dept < new Date().setHours(0, 0, 0, 0)) {
          throw new Error('Departure date is in the past.');
        }
        const maxDays = config.reservation.maxDaysAhead || 10;
        const horizon = new Date();
        horizon.setHours(0, 0, 0, 0);
        horizon.setDate(horizon.getDate() + maxDays);
        if (dept > horizon) {
          throw new Error(`Reservations are only allowed for flights within the next ${maxDays} days.`);
        }
      }

      // Verify the flight number against OACA's live schedule for TUN.
      // OACA only publishes today's flights, so this is enforced *only* when
      // the departure date matches today. Future flights get format-only
      // validation (already covered by the regex in flightService).
      if (flightNumber && departureDate) {
        const todayKey = new Date().toISOString().slice(0, 10);
        if (departureDate === todayKey) {
          const check = await verifyFlight({
            flightNumber,
            direction: flightDirection || 'departure',
            date: departureDate,
          });
          if (check.status === 'not_found') {
            throw new Error(`Flight ${flightNumber} is not in today's OACA schedule for Tunis-Carthage. Double-check the number.`);
          }
          // status === 'unavailable' (OACA unreachable) → fall through silently;
          // we don't want to block a real passenger when our upstream is flaky.
        }
      }

      // Load products and validate
      let totalAmount = 0;
      const enrichedItems = [];
      const categoryVolumes = {};  // for alcohol limit check
      const categoryUnits = {};    // for tobacco limit check
      const categoryQty = {};      // for general limit check

      for (const item of items) {
        const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
        const [[product]] = await connection.execute(
          `SELECT p.*, c.name AS category_name
           FROM products p JOIN categories c ON p.category_id = c.id
           WHERE p.id = ? AND p.is_active = 1 FOR UPDATE`,
          [item.productId || item.product_id]
        );
        if (!product) throw new Error(`Product ${item.productId || item.product_id} not found.`);
        if (product.stock < qty) throw new Error(`Insufficient stock for "${product.name}". Available: ${product.stock}`);

        // Age restriction check
        if (product.age_restricted) {
          if (!user.date_of_birth) throw new Error(`Age verification required for "${product.name}". Please add your date of birth to your profile.`);
          const dob = new Date(user.date_of_birth);
          const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000));
          if (age < 18) throw new Error(`You must be 18 or older to purchase "${product.name}".`);
        }

        const cat = product.category_name;
        categoryQty[cat] = (categoryQty[cat] || 0) + qty;
        if (product.alcohol_volume_ml) categoryVolumes[cat] = (categoryVolumes[cat] || 0) + product.alcohol_volume_ml * qty;

        totalAmount += parseFloat(product.price) * qty;
        enrichedItems.push({ product, qty });
      }

      // Duty-free limits check
      const [limits] = await connection.execute('SELECT * FROM duty_free_limits');
      for (const limit of limits) {
        const qty = categoryQty[limit.category_name] || 0;
        const vol = categoryVolumes[limit.category_name] || 0;
        if (limit.max_quantity && qty > limit.max_quantity) {
          throw new Error(`Maximum ${limit.max_quantity} items allowed for category "${limit.category_name}".`);
        }
        if (limit.max_volume_ml && vol > limit.max_volume_ml) {
          throw new Error(`Maximum ${limit.max_volume_ml}ml allowed for category "${limit.category_name}".`);
        }
      }

      const finalAmount = totalAmount;

      // Calculate timestamps — combine date + time for accurate pickup window
      const now = new Date();
      const resolvedDepartureDate = departureDate || null;
      let departureDateTime = null;
      if (resolvedDepartureDate) {
        // Build full datetime from date + time (e.g. "2026-04-22" + "07:27")
        const timeStr = departureTime ? departureTime : '00:00';
        departureDateTime = new Date(`${resolvedDepartureDate}T${timeStr}:00`);
      }
      const pickupStart = departureDateTime ? new Date(departureDateTime.getTime() - 3 * 3600 * 1000) : null;
      const pickupEnd   = departureDateTime ? new Date(departureDateTime.getTime() - 1 * 3600 * 1000) : null;
      const expiresAt = pickupEnd
        ? pickupEnd
        : new Date(now.getTime() + config.reservation.expiryHours * 3600 * 1000);
      const qrToken = crypto.randomUUID().replace(/-/g, '');

      // Insert reservation — flight info stored here, not on user profile
      const [result] = await connection.execute(
        `INSERT INTO reservations
         (user_id, status, total_amount, pickup_window_start, pickup_window_end, expires_at, qr_code_token, counter_id, notes,
          flight_number, departure_date, departure_time, flight_direction, flight_destination)
         VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, finalAmount, pickupStart, pickupEnd, expiresAt, qrToken, counterId || null, notes || null,
         flightNumber || null, resolvedDepartureDate || null, departureTime || null,
         flightDirection || 'departure', destination || null]
      );
      const reservationId = result.insertId;

      // Insert items and deduct stock
      for (const { product, qty } of enrichedItems) {
        await connection.execute(
          'INSERT INTO reservation_items (reservation_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [reservationId, product.id, qty, product.price]
        );
        await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, product.id]);
      }

      await connection.commit();
      return Reservation.findById(reservationId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async updateStatus(id, status, { staffId, cancellationReason } = {}) {
    const reservation = await Reservation.findById(id);
    if (!reservation) throw new Error('Reservation not found.');

    const updates = ['status = ?'];
    const values = [status];

    if (status === 'collected') {
      updates.push('collected_at = NOW()');
      if (staffId) { updates.push('collected_by_staff_id = ?'); values.push(staffId); }
    }
    if (status === 'cancelled' && cancellationReason) {
      updates.push('cancellation_reason = ?');
      values.push(cancellationReason);
    }
    values.push(id);

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(`UPDATE reservations SET ${updates.join(', ')} WHERE id = ?`, values);

      if (status === 'cancelled') {
        // Restore stock
        const [items] = await connection.execute(
          'SELECT product_id, quantity FROM reservation_items WHERE reservation_id = ?', [id]
        );
        for (const item of items) {
          await connection.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.product_id]);
        }
      }

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    return Reservation.findById(id);
  },

  async checkCancellationDeadline(reservationId) {
    const [[row]] = await db.execute(
      `SELECT r.departure_date FROM reservations r WHERE r.id = ?`,
      [reservationId]
    );
    if (!row || !row.departure_date) return { canCancel: true, hoursUntilFlight: null };
    const now = Date.now();
    const departure = new Date(row.departure_date).getTime();
    const hoursUntilFlight = (departure - now) / 3600000;
    return {
      canCancel: hoursUntilFlight > config.reservation.minHoursBeforeFlight,
      hoursUntilFlight: Math.round(hoursUntilFlight * 10) / 10,
    };
  },

  async expireOldReservations() {
    const [result] = await db.execute(
      `UPDATE reservations SET status = 'expired'
       WHERE expires_at < NOW() AND status NOT IN ('collected','cancelled','expired')`
    );
    return result.affectedRows;
  },

  async getItems(reservationId) {
    const [rows] = await db.execute('SELECT product_id, quantity FROM reservation_items WHERE reservation_id = ?', [reservationId]);
    return rows;
  },
};

module.exports = Reservation;
