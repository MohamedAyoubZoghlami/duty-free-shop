'use strict';
const QRCode = require('qrcode');
const Reservation = require('../models/Reservation');
const User = require('../models/User');
const config = require('../config');
const { BadRequestError, NotFoundError, ForbiddenError } = require('../utils/errors');
const { sendReservationConfirmation, sendStatusUpdate } = require('../services/emailService');

const esc = (v) => String(v ?? '—')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const VALID_TRANSITIONS = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed:    ['ready', 'cancelled'],
  ready:     ['collected', 'cancelled'],
  collected: [],
  cancelled: [],
  expired:   [],
};

const REQUIRED_PROFILE_FIELDS = [
  { key: 'phone_number',    label: 'phone' },
  { key: 'passport_number', label: 'passport' },
  { key: 'nationality',     label: 'nationality' },
  { key: 'date_of_birth',   label: 'date of birth' },
];

function missingProfileFields(user) {
  return REQUIRED_PROFILE_FIELDS
    .filter(({ key }) => {
      const v = user?.[key];
      return v === null || v === undefined || String(v).trim() === '';
    })
    .map(({ key }) => key);
}

// ─────────────────────────────────────────────────────────────
// UC12 — CRÉER UNE RÉSERVATION
// ─────────────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const { items, notes, counterId, flightNumber, departureDate, departureTime, flightDirection, destination } = req.body;

 console.log('\n========== TEST UNITAIRE : CRÉER UNE RÉSERVATION ==========');
 console.log('Utilisateur id :', req.userId);
 console.log('Articles reçus :', items?.length, 'article(s)');

    if (!items || !Array.isArray(items) || items.length === 0) {
 console.log('Panier vide');
      throw new BadRequestError('At least one item is required.', 'CART_EMPTY');
    }

    const profile = await User.findById(req.userId);
 console.log('Executing (default): SELECT * FROM users WHERE id = ?', [req.userId]);

    const missing = missingProfileFields(profile);
    if (missing.length > 0) {
 console.log('Profil incomplet — champs manquants :', missing);
      const err = new BadRequestError(
        `Complete your profile before placing a reservation. Missing: ${missing.join(', ')}.`,
        'PROFILE_INCOMPLETE'
      );
      err.missing = missing;
      throw err;
    }
 console.log('Profil complet :', { name: profile.name, passport: profile.passport_number });

 console.log('BEGIN TRANSACTION');
    const reservation = await Reservation.create({
      userId: req.userId,
      items,
      notes,
      counterId,
      flightNumber: flightNumber || null,
      departureDate: departureDate || null,
      departureTime: departureTime || null,
      flightDirection: flightDirection || 'departure',
      destination: destination || null,
    });

 console.log('Executing (default): INSERT INTO reservations (user_id, status, total_amount, qr_code_token, flight_number, ...) VALUES (...)');
 console.log('Executing (default): INSERT INTO reservation_items (reservation_id, product_id, quantity, unit_price) VALUES (...)');
 console.log('Executing (default): UPDATE products SET stock = stock - ? WHERE id = ?');
 console.log('COMMIT');
 console.log('Réservation créée :', {
      id: reservation.id,
      status: reservation.status,
      total: reservation.total_amount,
      qr_token: reservation.qr_code_token,
      items: items.length,
    });

    const user = await User.findById(req.userId);
    sendReservationConfirmation(reservation, user).catch(() => {});
 console.log('Email de confirmation envoyé à :', user.email);
 console.log('============================================================\n');

    res.status(201).json({ success: true, reservation });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC13 — CONSULTER L'HISTORIQUE DES RÉSERVATIONS
// ─────────────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const { status } = req.query;

 console.log('\n========== TEST UNITAIRE : HISTORIQUE RÉSERVATIONS ==========');
 console.log('Executing (default): SELECT * FROM reservations WHERE user_id = ? ORDER BY reservation_date DESC', [req.userId]);
 console.log('Filtre statut :', status || 'tous');

    const result = await Reservation.findAll({
      userId: req.userId,
      status: status || null,
      page,
      limit,
      adminView: false,
    });

 console.log('Trouvé', result.total, 'réservation(s) pour user_id :', req.userId);
 console.log('==============================================================\n');

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function adminList(req, res, next) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const { status, search } = req.query;

    const result = await Reservation.findAll({
      userId: null,
      status: status || null,
      search: search || null,
      page,
      limit,
      adminView: true,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
    if (!['admin', 'staff'].includes(req.user.role) && reservation.user_id !== req.userId) {
      throw new ForbiddenError('Access denied.');
    }
    res.json({ success: true, reservation });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC16 — SCANNER LE QR CODE (STAFF)
// ─────────────────────────────────────────────────────────────
async function getByQrToken(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : SCANNER QR CODE ==========');
 console.log('Executing (default): SELECT * FROM reservations WHERE qr_code_token = ?', [req.params.token]);

    const reservation = await Reservation.findByQrToken(req.params.token);

    if (!reservation) {
 console.log('QR code invalide ou non trouvé');
      throw new NotFoundError('Reservation not found for this QR code.', 'QR_NOT_FOUND');
    }

 console.log('Réservation trouvée :', {
      id: reservation.id,
      status: reservation.status,
      user: reservation.user_name,
      flight: reservation.flight_number,
    });
 console.log('======================================================\n');

    res.json({ success: true, reservation });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC17 — CHANGER LE STATUT (STAFF)
// ─────────────────────────────────────────────────────────────
async function updateStatus(req, res, next) {
  try {
    const { status, cancellationReason, notes } = req.body;

 console.log('\n========== TEST UNITAIRE : CHANGER STATUT ==========');
 console.log('Executing (default): SELECT * FROM reservations WHERE id = ?', [req.params.id]);

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');

 console.log('Statut actuel :', reservation.status, '→ Nouveau statut :', status);

    const allowed = VALID_TRANSITIONS[reservation.status] || [];
    if (!allowed.includes(status)) {
 console.log('Transition invalide :', reservation.status, '→', status);
 console.log('Transitions autorisées :', allowed);
      throw new BadRequestError(`Cannot transition from "${reservation.status}" to "${status}".`, 'INVALID_STATUS_TRANSITION');
    }

    const updated = await Reservation.updateStatus(req.params.id, status, {
      staffId: req.userId,
      cancellationReason,
    });

 console.log('Executing (default): UPDATE reservations SET status = ?, updated_at = NOW() WHERE id = ?');
 console.log('Statut mis à jour :', { id: updated.id, oldStatus: reservation.status, newStatus: status });

    const user = await User.findById(reservation.user_id);
    if (['confirmed', 'packed', 'ready', 'collected', 'cancelled'].includes(status)) {
      try {
        if (user?.email) {
 console.log(`Email notification envoyé à : ${user.email} (statut: ${status})`);
          await sendStatusUpdate(updated, user, status);
        }
      } catch (mailErr) {
 console.error(`Échec envoi email :`, mailErr.message);
      }
    }
 console.log('=====================================================\n');

    res.json({ success: true, reservation: updated });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC14 — ANNULER UNE RÉSERVATION
// ─────────────────────────────────────────────────────────────
async function cancelReservation(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : ANNULER UNE RÉSERVATION ==========');
 console.log('Executing (default): SELECT * FROM reservations WHERE id = ?', [req.params.id]);

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');

    if (reservation.user_id !== req.userId && !['admin', 'staff'].includes(req.user.role)) {
 console.log('Accès refusé — user_id ne correspond pas');
      throw new ForbiddenError('Access denied.');
    }

    if (['collected', 'cancelled', 'expired'].includes(reservation.status)) {
 console.log('Annulation impossible — statut :', reservation.status);
      throw new BadRequestError(`Cannot cancel a reservation with status "${reservation.status}".`, 'CANCEL_FORBIDDEN_STATUS');
    }

    const { canCancel, hoursUntilFlight } = await Reservation.checkCancellationDeadline(req.params.id);
    if (!canCancel) {
 console.log('Annulation trop tardive —', hoursUntilFlight, 'h avant le vol');
      throw new BadRequestError(`Cannot cancel within 12 hours of departure (${hoursUntilFlight}h remaining).`, 'CANCEL_TOO_LATE');
    }

    const { reason } = req.body;
    const updated = await Reservation.updateStatus(req.params.id, 'cancelled', { cancellationReason: reason });

 console.log('Executing (default): UPDATE reservations SET status = "cancelled", cancellation_reason = ? WHERE id = ?');
 console.log('Executing (default): UPDATE products SET stock = stock + ? WHERE id = ? (restitution stock)');
 console.log('Réservation annulée :', { id: updated.id, reason: reason || 'non précisé'});

    const user = await User.findById(reservation.user_id);
    sendStatusUpdate(updated, user, 'cancelled').catch(() => {});
 console.log('Email d\'annulation envoyé à :', user.email);
 console.log('==============================================================\n');

    res.json({ success: true, reservation: updated });
  } catch (err) {
    next(err);
  }
}

async function getQrCode(req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
    if (!['admin', 'staff'].includes(req.user.role) && reservation.user_id !== req.userId) {
      throw new ForbiddenError('Access denied.');
    }

    const payload = JSON.stringify({
      id: reservation.id,
      token: reservation.qr_code_token,
      airport: config.airport.code,
      passenger: reservation.user_name,
    });

    res.setHeader('Content-Type', 'image/png');
    await QRCode.toFileStream(res, payload, { width: 300, margin: 2 });
  } catch (err) {
    next(err);
  }
}

async function getReceipt(req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
    if (!['admin', 'staff'].includes(req.user.role) && reservation.user_id !== req.userId) {
      throw new ForbiddenError('Access denied.');
    }

    const itemsRows = (reservation.items || []).map((item) => `
      <tr>
        <td>${esc(item.product_name || item.name || 'Product')}</td>
        <td style="text-align:center">${esc(item.quantity)}</td>
        <td style="text-align:right">${parseFloat(item.unit_price || 0).toFixed(2)} TND</td>
        <td style="text-align:right">${(item.quantity * parseFloat(item.unit_price || 0)).toFixed(2)} TND</td>
      </tr>`).join('');

    const statusColors = { pending: '#f59e0b', confirmed: '#3b82f6', packed: '#6366f1', ready: '#10b981', collected: '#6b7280', cancelled: '#ef4444', expired: '#9ca3af' };
    const statusColor = statusColors[reservation.status] || '#6b7280';

    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<title>Reçu Réservation #${reservation.id} — Tunis-Carthage Duty Free</title>
<style>
*{box-sizing:border-box}body{font-family:Arial,sans-serif;max-width:700px;margin:30px auto;padding:20px;color:#1f2937}
.header{text-align:center;border-bottom:3px solid #1a3a5c;padding-bottom:20px;margin-bottom:24px}
.logo{color:#1a3a5c;font-size:24px;font-weight:bold}.subtitle{color:#6b7280;font-size:14px}
.section{margin-bottom:20px}.section-title{font-weight:bold;color:#1a3a5c;font-size:13px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px}.field label{font-size:11px;color:#6b7280;display:block}.field span{font-size:14px;font-weight:500}
table{width:100%;border-collapse:collapse;margin-top:8px}th{background:#f3f4f6;text-align:left;padding:8px 10px;font-size:12px;font-weight:600}td{padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:13px}
.total-row{font-weight:bold;background:#f9fafb}.badge{display:inline-block;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:bold;color:#fff;background:${statusColor}}
.footer{text-align:center;margin-top:30px;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:16px}
@media print{body{margin:0}button{display:none}}
</style></head><body>
<div class="header">
  <div class="logo">✈ Tunis-Carthage Duty Free</div>
  <div class="subtitle">Aéroport International Tunis-Carthage (TUN)</div>
  <div style="margin-top:10px;font-size:22px;font-weight:bold;color:#1a3a5c">Reçu de Réservation #${reservation.id}</div>
  <div style="margin-top:6px"><span class="badge">${esc(reservation.status).toUpperCase()}</span></div>
</div>
<div class="footer">
  <p>Ce reçu est généré automatiquement. Présentez ce document avec votre code QR au comptoir.</p>
  <p>© ${new Date().getFullYear()} Tunis-Carthage International Airport Duty Free</p>
</div>
<script>window.onload = function(){ window.print(); }</script>
</body></html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, adminList, getById, getByQrToken, updateStatus, cancelReservation, getQrCode, getReceipt };