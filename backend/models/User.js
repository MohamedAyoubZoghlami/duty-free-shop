'use strict';
const db = require('../config/database');

const SAFE_FIELDS = 'id, name, email, role, phone_number, passport_number, nationality, date_of_birth, preferred_language, avatar_url, is_banned, is_email_verified, last_login, created_at';

const User = {
  async findById(id) {
    const [rows] = await db.execute(`SELECT ${SAFE_FIELDS} FROM users WHERE id = ?`, [id]);
    return rows[0] || null;
  },

  async findByEmail(email) {
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async create({ name, email, passwordHash, role = 'traveler' }) {
    const [result] = await db.execute(
      `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
      [name, email, passwordHash, role]
    );
    return result.insertId;
  },

  async updateProfile(id, fields) {
    const allowed = ['name', 'phone_number', 'passport_number', 'nationality', 'date_of_birth', 'preferred_language'];
    const updates = [];
    const values = [];
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(fields, key)) {
        updates.push(`${key} = ?`);
        values.push(fields[key] ?? null);
      }
    }
    if (updates.length === 0) return User.findById(id);
    values.push(id);
    await db.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    return User.findById(id);
  },

  // Returns true if another user already owns this passport number.
  async passportTaken(passportNumber, excludeUserId = null) {
    if (!passportNumber) return false;
    const [rows] = await db.execute(
      'SELECT id FROM users WHERE passport_number = ? AND id <> ? LIMIT 1',
      [passportNumber, excludeUserId || 0]
    );
    return rows.length > 0;
  },

  async updateAvatar(id, avatarUrl) {
    await db.execute('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, id]);
    return User.findById(id);
  },

  async getAvatarUrl(id) {
    const [rows] = await db.execute('SELECT avatar_url FROM users WHERE id = ?', [id]);
    return rows[0]?.avatar_url || null;
  },

  async updatePassword(id, passwordHash) {
    await db.execute('UPDATE users SET password = ?, password_reset_token = NULL, password_reset_expires = NULL WHERE id = ?', [passwordHash, id]);
  },

  /**
   * Store a 6-digit verification code that expires in N minutes.
   * Re-used both for new signups and resends.
   */
  async setVerificationCode(id, code, expiresMinutes = 10) {
    const expires = new Date(Date.now() + expiresMinutes * 60 * 1000);
    await db.execute(
      'UPDATE users SET email_verification_token = ?, email_verification_expires = ? WHERE id = ?',
      [code, expires, id]
    );
  },

  async findByVerificationCode(email, code) {
    const [rows] = await db.execute(
      `SELECT * FROM users
       WHERE email = ?
         AND email_verification_token = ?
         AND email_verification_expires > NOW()`,
      [email, code]
    );
    return rows[0] || null;
  },

  async verifyEmail(id) {
    await db.execute(
      'UPDATE users SET is_email_verified = 1, email_verification_token = NULL, email_verification_expires = NULL WHERE id = ?',
      [id]
    );
  },

  async setPasswordResetToken(id, token, expires) {
    await db.execute('UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?', [token, expires, id]);
  },

  async findByPasswordResetToken(token) {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE password_reset_token = ? AND password_reset_expires > NOW()',
      [token]
    );
    return rows[0] || null;
  },

  async setRefreshToken(id, tokenHash) {
    await db.execute('UPDATE users SET refresh_token_hash = ? WHERE id = ?', [tokenHash, id]);
  },

  async clearRefreshToken(id) {
    await db.execute('UPDATE users SET refresh_token_hash = NULL WHERE id = ?', [id]);
  },

  async updateLastLogin(id) {
    await db.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
  },

  async setBanned(id, banned) {
    await db.execute('UPDATE users SET is_banned = ? WHERE id = ?', [banned ? 1 : 0, id]);
  },

  async findAll({ page = 1, limit = 20, search = '', banned = null } = {}) {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];
    if (search) {
      where += ' AND (name LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (banned !== null) {
      where += ' AND is_banned = ?';
      params.push(banned ? 1 : 0);
    }
    const [[{ total }]] = await db.execute(`SELECT COUNT(*) AS total FROM users ${where}`, params);
    const [users] = await db.execute(
      `SELECT ${SAFE_FIELDS} FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return { users, total, page, limit, totalPages: Math.ceil(total / limit) };
  },
};

module.exports = User;
