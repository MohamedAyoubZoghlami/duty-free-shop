/**
 * Admin dashboard analytics - most reserved products, reservations per month, sales simulation, category performance
 */
const db = require('../config/database');

/**
 * GET /api/admin/dashboard/stats
 * Aggregated stats for dashboard
 */
async function getStats(req, res, next) {
  try {
    const [[{ totalReservations }]] = await db.execute('SELECT COUNT(*) AS totalReservations FROM reservations');
    const [[{ totalUsers }]] = await db.execute("SELECT COUNT(*) AS totalUsers FROM users WHERE role = 'traveler'");
    const [[{ totalProducts }]] = await db.execute('SELECT COUNT(*) AS totalProducts FROM products WHERE is_active = 1');
    const [[{ pendingReservations }]] = await db.execute("SELECT COUNT(*) AS pendingReservations FROM reservations WHERE status = 'pending'");
    const [[{ lowStockProducts }]] = await db.execute('SELECT COUNT(*) AS lowStockProducts FROM products WHERE stock <= reorder_level AND is_active = 1');
    const [[{ totalRevenue }]] = await db.execute(
      "SELECT COALESCE(SUM(total_amount), 0) AS totalRevenue FROM reservations WHERE status IN ('confirmed','packed','ready','collected')"
    );

    res.json({
      success: true,
      stats: {
        totalReservations,
        totalUsers,
        totalProducts,
        pendingReservations,
        lowStockProducts,
        totalRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/dashboard/most-reserved-products
 */
async function mostReservedProducts(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT p.id, p.name, SUM(ri.quantity) AS total_quantity, SUM(ri.quantity * ri.unit_price) AS total_value
       FROM reservation_items ri
       JOIN products p ON ri.product_id = p.id
       JOIN reservations r ON ri.reservation_id = r.id
       WHERE r.status != 'cancelled'
       GROUP BY p.id, p.name
       ORDER BY total_quantity DESC
       LIMIT 10`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/dashboard/reservations-per-month
 */
async function reservationsPerMonth(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT DATE_FORMAT(reservation_date, '%Y-%m') AS month, COUNT(*) AS count
       FROM reservations
       WHERE reservation_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY month
       ORDER BY month`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/dashboard/sales-simulation
 * Total value of reservations (simulated sales)
 */
async function salesSimulation(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT 
         SUM(ri.quantity * ri.unit_price) AS total_sales,
         COUNT(DISTINCT r.id) AS orders_count
       FROM reservation_items ri
       JOIN reservations r ON ri.reservation_id = r.id
       WHERE r.status IN ('confirmed', 'collected')`
    );
    const [byMonth] = await db.execute(
      `SELECT DATE_FORMAT(r.reservation_date, '%Y-%m') AS month,
              SUM(ri.quantity * ri.unit_price) AS sales
       FROM reservation_items ri
       JOIN reservations r ON ri.reservation_id = r.id
       WHERE r.status IN ('confirmed', 'collected')
         AND r.reservation_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY month
       ORDER BY month`
    );
    res.json({
      success: true,
      data: {
        totalSales: rows[0]?.total_sales || 0,
        ordersCount: rows[0]?.orders_count || 0,
        byMonth,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/dashboard/category-performance
 */
async function categoryPerformance(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT c.id, c.name,
              COUNT(DISTINCT ri.id) AS items_count,
              SUM(ri.quantity) AS total_quantity,
              SUM(ri.quantity * ri.unit_price) AS total_value
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN reservation_items ri ON ri.product_id = p.id
       LEFT JOIN reservations r ON ri.reservation_id = r.id AND r.status != 'cancelled'
       GROUP BY c.id, c.name
       ORDER BY total_value DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/dashboard/sidebar-counts
 * Lightweight aggregate the admin & staff sidebars poll every ~30s to render
 * unread/pending badges next to each nav item. One round-trip, all counts.
 */
async function sidebarCounts(_req, res, next) {
  try {
    const [byStatus]  = await db.execute(
      `SELECT status, COUNT(*) AS n
         FROM reservations
        WHERE status IN ('pending','confirmed','packed','ready','collected')
        GROUP BY status`
    );
    const reservationsByStatus = byStatus.reduce((acc, r) => { acc[r.status] = r.n; return acc; }, {});

    const [[{ totalReservations }]] = await db.execute('SELECT COUNT(*) AS totalReservations FROM reservations');
    const [[{ totalUsers       }]] = await db.execute("SELECT COUNT(*) AS totalUsers FROM users WHERE role = 'traveler'");
    const [[{ totalProducts    }]] = await db.execute('SELECT COUNT(*) AS totalProducts FROM products WHERE is_active = 1');
    const [[{ totalCategories  }]] = await db.execute('SELECT COUNT(*) AS totalCategories FROM categories');
    const [[{ lowStockProducts }]] = await db.execute('SELECT COUNT(*) AS lowStockProducts FROM products WHERE stock <= reorder_level AND is_active = 1');

    res.json({
      success: true,
      counts: {
        // Admin sidebar
        totalReservations,
        pendingReservations: reservationsByStatus.pending || 0,
        totalUsers,
        totalProducts,
        totalCategories,
        lowStockProducts,
        // Staff sidebar — granular per-status
        reservationsByStatus: {
          pending:   reservationsByStatus.pending   || 0,
          confirmed: reservationsByStatus.confirmed || 0,
          packed:    reservationsByStatus.packed    || 0,
          ready:     reservationsByStatus.ready     || 0,
          collected: reservationsByStatus.collected || 0,
        },
      },
    });
  } catch (err) { next(err); }
}

/**
 * GET /api/admin/dashboard/recent-users
 * Last 8 travelers who signed up — used in the admin overview side panel.
 */
async function recentUsers(_req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT id, name, email, role, avatar_url, created_at, last_login
       FROM users
       WHERE role = 'traveler'
       ORDER BY created_at DESC
       LIMIT 8`
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

/**
 * GET /api/admin/dashboard/recent-reservations
 * Last 8 reservations across the platform — used in the admin overview side panel.
 */
async function recentReservations(_req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT r.id, r.status, r.total_amount, r.reservation_date,
              r.flight_number, r.departure_date,
              u.name AS user_name, u.email AS user_email
       FROM reservations r
       JOIN users u ON r.user_id = u.id
       ORDER BY r.reservation_date DESC
       LIMIT 8`
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

module.exports = {
  getStats,
  mostReservedProducts,
  reservationsPerMonth,
  salesSimulation,
  categoryPerformance,
  recentUsers,
  recentReservations,
  sidebarCounts,
};
