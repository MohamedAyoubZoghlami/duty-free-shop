'use strict';
const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
const config = require('../config');
const pool = require('../config/database');

const createTransporter = () =>
  nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: config.email.user ? { user: config.email.user, pass: config.email.pass } : undefined,
  });

// One-shot SMTP probe at boot — surfaces auth/connection errors loudly
// instead of letting them silently sink every notification.
const verifyTransport = async () => {
  if (!config.email.user) {
 console.warn('[Email] SMTP not configured (EMAIL_USER missing) — emails disabled.');
    return false;
  }
  try {
    await createTransporter().verify();
 console.log(`[Email] SMTP ready (${config.email.host}:${config.email.port} as ${config.email.user})`);
    return true;
  } catch (err) {
 console.error('[Email] SMTP verify FAILED:', err.message);
    return false;
  }
};

const baseTemplate = (content) => `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:0}
.container{max-width:600px;margin:30px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1)}
.header{background:linear-gradient(135deg,#1a3a5c 0%,#2563eb 100%);color:#fff;padding:30px 40px;text-align:center}
.header h1{margin:0;font-size:22px}.header p{margin:5px 0 0;opacity:.8;font-size:14px}
.body{padding:30px 40px}.footer{background:#f8f9fa;padding:20px 40px;text-align:center;font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb}
.status-badge{display:inline-block;padding:6px 16px;border-radius:20px;font-size:13px;font-weight:bold}
.table{width:100%;border-collapse:collapse;margin:16px 0}
.table th{background:#f3f4f6;text-align:left;padding:10px 12px;font-size:13px}
.table td{padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:13px}
.total-row{font-weight:bold;background:#f9fafb}
.btn{display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:16px}
.info-box{background:#eff6ff;border-left:4px solid #2563eb;padding:14px 16px;border-radius:4px;margin:16px 0}
</style></head>
<body><div class="container">
<div class="header"><h1>✈️ Tunis-Carthage Duty Free</h1><p>Aéroport International Tunis-Carthage (TUN)</p></div>
<div class="body">${content}</div>
<div class="footer"><p>© ${new Date().getFullYear()} Tunis-Carthage International Airport Duty Free</p><p>Cet email a été envoyé automatiquement — merci de ne pas répondre directement.</p></div>
</div></body></html>`;

const sendEmail = async (to, subject, html, { userId, reservationId, type, attachments } = {}) => {
  // Don't attempt to send if email is not configured
  if (!config.email.user) {
 console.log(`[Email] Skipped (SMTP not configured): type=${type} to=${to}`);
    return false;
  }
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({ from: config.email.from, to, subject, html, attachments });
 console.log(`[Email] Sent type=${type} to=${to} reservation=${reservationId || '—'} messageId=${info.messageId}`);
    if (userId) {
      await pool.execute(
        `INSERT INTO email_notifications (user_id, reservation_id, type, status, sent_at) VALUES (?,?,?,'sent',NOW())`,
        [userId, reservationId || null, type || 'general']
 ).catch((dbErr) => console.error('[Email] notification log insert failed:', dbErr.message));
    }
    return true;
  } catch (err) {
 console.error(`[Email] FAILED type=${type} to=${to} reservation=${reservationId || '—'}:`, err.message);
    if (userId) {
      await pool.execute(
        `INSERT INTO email_notifications (user_id, reservation_id, type, status, error_message) VALUES (?,?,?,'failed',?)`,
        [userId, reservationId || null, type || 'general', err.message]
      ).catch(() => {});
    }
    return false;
  }
};

const sendReservationConfirmation = async (reservation, user) => {
  const itemsRows = (reservation.items || []).map((item) =>
    `<tr><td>${item.product_name || item.name || 'Product'}</td><td style="text-align:center">${item.quantity}</td><td style="text-align:right">${parseFloat(item.unit_price || item.price || 0).toFixed(2)} TND</td><td style="text-align:right">${(item.quantity * parseFloat(item.unit_price || item.price || 0)).toFixed(2)} TND</td></tr>`
  ).join('');

  // Generate QR code as PNG Buffer (CID inline — Gmail-compatible)
  let qrBuffer = null;
  try {
    const payload = JSON.stringify({
      id: reservation.id,
      token: reservation.qr_code_token,
      airport: config.airport.code,
      passenger: reservation.user_name,
    });
    qrBuffer = await QRCode.toBuffer(payload, { type: 'png', width: 180, margin: 1 });
  } catch (_) {}

  const reservationUrl = `http://localhost:3000/reservations/${reservation.id}`;

  const html = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0;text-align:center">Confirmation de Réservation</h2>
    <p style="text-align:center">Bonjour <strong>${user.name}</strong>,</p>
    <p style="text-align:center">Votre réservation duty-free a été confirmée avec succès.</p>

    <div style="background:#FFFFFF;border:1px solid #e5e7eb;border-radius:8px;padding:20px 24px;margin:20px 0;text-align:center;color:#1F2937">
      <div style="margin-bottom:6px"><strong>N° de réservation :</strong> #${reservation.id}</div>
      <div style="margin-bottom:6px"><strong>Vol :</strong> ${reservation.flight_number || 'N/A'}</div>
      <div style="margin-bottom:6px"><strong>Date de départ :</strong> ${reservation.departure_date ? new Date(reservation.departure_date + 'T00:00:00').toLocaleDateString('fr-FR') : 'N/A'}</div>
      <div><strong>Fenêtre de retrait :</strong> ${reservation.pickup_window_start ? new Date(reservation.pickup_window_start).toLocaleString('fr-FR') : 'Voir détails'}</div>
    </div>

    <table class="table">
      <thead><tr><th>Produit</th><th style="text-align:center">Qté</th><th style="text-align:right">Prix unitaire</th><th style="text-align:right">Sous-total</th></tr></thead>
      <tbody>${itemsRows}</tbody>
      <tfoot><tr class="total-row"><td colspan="3">Total</td><td style="text-align:right">${parseFloat(reservation.total_amount || 0).toFixed(2)} TND</td></tr></tfoot>
    </table>

    <div style="text-align:center;margin:24px 0">
      <p style="color:#1F2937;margin-bottom:12px;font-size:14px">Présentez ce code QR au comptoir lors du retrait :</p>
      ${qrBuffer ? `<img src="cid:qrcode@dutyfree" alt="QR Code réservation #${reservation.id}" width="180" height="180" style="display:block;margin:0 auto;border:1px solid #e5e7eb;border-radius:8px;padding:8px" />` : `<p style="color:#6b7280;font-size:13px">Code QR disponible sur votre espace réservation.</p>`}
    </div>

    <div style="text-align:center;margin-top:24px">
      <a href="${reservationUrl}" style="display:inline-block;background:#1A3A5C;color:#FFFFFF;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:14px">Voir ma réservation</a>
    </div>
  `);

  const attachments = qrBuffer ? [{ filename: 'qrcode.png', content: qrBuffer, cid: 'qrcode@dutyfree' }] : undefined;

  return sendEmail(user.email, 'Confirmation de réservation — Tunis-Carthage Duty Free', html, {
    userId: user.id, reservationId: reservation.id, type: 'reservation_confirmed', attachments,
  });
};

const sendStatusUpdate = async (reservation, user, newStatus) => {
  const statusMessages = {
    packed:    { label: 'En cours de préparation', color: '#f59e0b', msg: 'Votre commande est en cours de préparation par notre équipe.' },
    ready:     { label: 'Prête pour retrait',      color: '#10b981', msg: 'Votre commande est prête ! Rendez-vous au comptoir avec votre code QR.' },
    collected: { label: 'Retirée',                 color: '#6b7280', msg: 'Votre commande a été retirée avec succès. Bon voyage !' },
    cancelled: { label: 'Annulée',                 color: '#ef4444', msg: 'Votre réservation a été annulée.' },
    confirmed: { label: 'Confirmée',               color: '#3b82f6', msg: 'Votre réservation a été confirmée.' },
  };
  const info = statusMessages[newStatus] || { label: newStatus, color: '#6b7280', msg: '' };

  const reservationUrl = `http://localhost:3000/reservations/${reservation.id}`;

  const html = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0;text-align:center">Mise à jour de votre réservation</h2>
    <p style="text-align:center">Bonjour <strong>${user.name}</strong>,</p>
    <p style="text-align:center">Le statut de votre réservation a été mis à jour :</p>

    <div style="background:#FFFFFF;border:1px solid #e5e7eb;border-radius:8px;padding:20px 24px;margin:20px 0;text-align:center;color:#1F2937">
      <div style="margin-bottom:10px"><strong>N° de réservation :</strong> #${reservation.id}</div>
      <div style="margin-bottom:10px"><strong>Vol :</strong> ${reservation.flight_number || 'N/A'}</div>
      <div>
        <span style="display:inline-block;padding:6px 18px;border-radius:20px;font-size:13px;font-weight:bold;background:${info.color};color:#fff">${info.label}</span>
      </div>
    </div>

    <p style="text-align:center;color:#1F2937">${info.msg}</p>

    <div style="text-align:center;margin-top:24px">
      <a href="${reservationUrl}" style="display:inline-block;background:#1A3A5C;color:#FFFFFF;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:14px">Voir ma réservation</a>
    </div>
  `);

  return sendEmail(user.email, `Réservation #${reservation.id} — ${info.label}`, html, {
    userId: user.id, reservationId: reservation.id, type: `status_${newStatus}`,
  });
};

/**
 * Send a 6-digit verification code (no clickable link).
 * `code` is rendered as a big monospaced block so it's easy to copy by hand
 * or by triple-click; the user types it back into the signup form.
 */
const sendEmailVerification = async (user, code) => {
  const html = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0;text-align:center">Vérification de votre email</h2>
    <p style="text-align:center">Bonjour <strong>${user.name}</strong>,</p>
    <p style="text-align:center;color:#4b5563">
      Voici votre code de vérification. Saisissez-le dans la page d'inscription pour activer votre compte.
    </p>

    <div style="margin:28px auto;text-align:center">
      <div style="display:inline-block;background:#f3f4f6;border:1px solid #e5e7eb;border-radius:8px;padding:18px 28px">
        <div style="font-family:'Courier New',monospace;font-size:36px;letter-spacing:8px;font-weight:bold;color:#1a3a5c">
          ${code}
        </div>
      </div>
    </div>

    <p style="text-align:center;font-size:13px;color:#6b7280">
      Ce code expire dans <strong>10 minutes</strong>.<br>
      Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.
    </p>
  `);
  return sendEmail(user.email, `Code de vérification : ${code}`, html, {
    userId: user.id, type: 'email_verification',
  });
};

const sendPasswordReset = async (user, token) => {
  const resetUrl = `${config.frontendUrl}/reset-password?token=${token}`;
  const html = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0">Réinitialisation du mot de passe</h2>
    <p>Bonjour <strong>${user.name}</strong>,</p>
    <p>Cliquez sur le bouton ci-dessous pour réinitialiser votre mot de passe :</p>
    <a href="${resetUrl}" class="btn">Réinitialiser mon mot de passe</a>
    <p style="margin-top:16px;font-size:13px;color:#6b7280">Ce lien expire dans 1 heure. Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.</p>
  `);
  return sendEmail(user.email, 'Réinitialisation du mot de passe — Tunis-Carthage Duty Free', html, {
    userId: user.id, type: 'password_reset',
  });
};

/**
 * Contact form: sends two emails.
 *   1. Notification to the support inbox (your address).
 *   2. Auto-reply to the customer confirming receipt.
 *
 * The notification email has `replyTo` set to the customer so you can just
 * hit Reply in Gmail and the response goes back to them directly.
 */
const sendContactMessage = async ({ name, email, subject, message }) => {
  if (!config.email.user) {
 console.warn('[Email] Contact form: SMTP not configured, skipping send.');
    return false;
  }

  const supportInbox = process.env.SUPPORT_EMAIL || config.email.user;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const messageHtml = esc(message).replace(/\n/g, '<br>');
  const now = new Date().toLocaleString('fr-FR');

  // 1) Internal email to support
  const internalHtml = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0">New contact form submission</h2>
    <p>You received a new message from the duty-free contact form:</p>
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:14px 18px;margin:16px 0">
      <div style="margin-bottom:8px"><strong>Name:</strong> ${esc(name)}</div>
      <div style="margin-bottom:8px"><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a></div>
      <div style="margin-bottom:8px"><strong>Subject:</strong> ${esc(subject)}</div>
      <div style="margin-bottom:8px"><strong>Submitted:</strong> ${now}</div>
    </div>
    <div style="background:#fff;border-left:4px solid #1a3a5c;padding:14px 16px;margin:16px 0">
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937">${messageHtml}</p>
    </div>
    <p style="font-size:12px;color:#6b7280;margin-top:24px">
      Just hit <strong>Reply</strong> on this email — the response goes straight to the customer.
    </p>
  `);

  // 2) Auto-reply to the customer
  const replyHtml = baseTemplate(`
    <h2 style="color:#1a3a5c;margin-top:0">Thanks — we received your message</h2>
    <p>Hi <strong>${esc(name)}</strong>,</p>
    <p>Thanks for reaching out to Tunis-Carthage Duty Free. We've received your message and our team will get back to you shortly. Here's a copy of what you sent us:</p>
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:14px 18px;margin:16px 0">
      <div style="margin-bottom:8px"><strong>Subject:</strong> ${esc(subject)}</div>
      <div style="margin-top:10px;color:#1f2937;line-height:1.6;font-size:14px">${messageHtml}</div>
    </div>
    <p style="font-size:13px;color:#6b7280">
      You can simply reply to this email to add more details — your reply will reach us directly.
    </p>
  `);

  try {
    const transporter = createTransporter();
    // Internal — replyTo set to customer so support can answer in one click
    await transporter.sendMail({
      from:    config.email.from,
      to:      supportInbox,
      replyTo: `${name} <${email}>`,
      subject: `[Duty Free Contact] ${subject}`,
      html:    internalHtml,
    });
    // Auto-reply — replyTo support so customer can answer back
    await transporter.sendMail({
      from:    config.email.from,
      to:      email,
      replyTo: supportInbox,
      subject: `We received your message — Tunis-Carthage Duty Free`,
      html:    replyHtml,
    });
 console.log(`[Email] Contact form: notif → ${supportInbox}, ack → ${email}`);
    return true;
  } catch (err) {
 console.error('[Email] Contact form FAILED:', err.message);
    throw err;
  }
};

module.exports = { sendEmail, sendReservationConfirmation, sendStatusUpdate, sendEmailVerification, sendPasswordReset, sendContactMessage, verifyTransport };
