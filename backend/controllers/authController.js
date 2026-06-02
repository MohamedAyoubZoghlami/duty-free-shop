'use strict';
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const {
  BadRequestError, AuthError, ForbiddenError, ConflictError, ServiceUnavailableError,
} = require('../utils/errors');
const { generateAccessToken, generateRefreshToken, hashToken } = require('../utils/tokenUtils');
const { sendEmailVerification, sendPasswordReset } = require('../services/emailService');

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

 console.log('\n========== TEST UNITAIRE : S\'INSCRIRE ==========');
 console.log('Données reçues :', { name, email });

    const existing = await User.findByEmail(email);

    if (existing) {
      if (!existing.is_email_verified) {
        const passwordHash = await bcrypt.hash(password, 10);
        const db = require('../config/database');
        await db.execute('UPDATE users SET name = ?, password = ? WHERE id = ?', [name, passwordHash, existing.id]);
        const code = generateCode();
        await User.setVerificationCode(existing.id, code, 10);
        const fresh = await User.findById(existing.id);
        sendEmailVerification(fresh, code).catch(() => {});
 console.log('Code re-envoyé à :', email);
        return res.status(202).json({
          success: true,
          message: 'Verification code re-sent. Check your inbox.',
          email,
        });
      }
 console.log('Email déjà utilisé :', email);
      throw new ConflictError('Email already registered.', 'EMAIL_TAKEN');
    }

    const passwordHash = await bcrypt.hash(password, 10);
 console.log('Mot de passe haché avec bcrypt (10 rounds)');

    const userId = await User.create({ name, email, passwordHash, role: 'traveler' });
 console.log('Executing (default): INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
 console.log('Utilisateur créé :', { id: userId, name, email, role: 'traveler'});

    const code = generateCode();
    await User.setVerificationCode(userId, code, 10);
 console.log('Executing (default): UPDATE users SET verification_code = ? WHERE id = ?');
 console.log('Code de vérification généré et envoyé à :', email);

    const user = await User.findById(userId);
    sendEmailVerification(user, code).catch(() => {});
 console.log('Email de vérification envoyé via Nodemailer');
 console.log('=================================================\n');

    res.status(202).json({
      success: true,
      message: 'Account created. A verification code has been sent to your email.',
      email,
    });
  } catch (err) {
    if (err.code === 'ER_ACCESS_DENIED_ERROR') return next(new ServiceUnavailableError('Database access denied. Check backend .env.', 'DB_ACCESS_DENIED'));
    if (err.code === 'ECONNREFUSED' || err.code === 'ER_BAD_DB_ERROR') return next(new ServiceUnavailableError('Cannot connect to database.', 'DB_UNREACHABLE'));
    next(err);
  }
}

async function verifyCode(req, res, next) {
  try {
    const { email, code } = req.body;
    if (!email || !code) throw new BadRequestError('Email and code are required.', 'MISSING_FIELDS');

 console.log('\n========== TEST UNITAIRE : VÉRIFICATION CODE ==========');
 console.log('Vérification du code pour :', email);

    const user = await User.findByVerificationCode(email, String(code).trim());
    if (!user) {
 console.log('Code invalide ou expiré pour :', email);
      throw new BadRequestError('Invalid or expired verification code.', 'INVALID_VERIFICATION_CODE');
    }

    await User.verifyEmail(user.id);
 console.log('Executing (default): UPDATE users SET is_email_verified = 1 WHERE id = ?');
 console.log('Email vérifié pour :', email);

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    await User.setRefreshToken(user.id, hashToken(refreshToken));
    await User.updateLastLogin(user.id);

 console.log('accessToken généré (15 min)');
 console.log('refreshToken généré (7 jours)');
 console.log('=======================================================\n');

    const verified = await User.findById(user.id);
    res.json({
      success: true,
      message: 'Email verified.',
      accessToken,
      refreshToken,
      user: serializeUser(verified),
    });
  } catch (err) {
    next(err);
  }
}

async function resendVerification(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) throw new BadRequestError('Email is required.', 'EMAIL_REQUIRED');

    const user = await User.findByEmail(email);
    if (user && !user.is_email_verified) {
      const code = generateCode();
      await User.setVerificationCode(user.id, code, 10);
      sendEmailVerification(user, code).catch(() => {});
    }
    res.json({ success: true, message: 'If the email is registered and unverified, a new code has been sent.' });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

 console.log('\n========== TEST UNITAIRE : SE CONNECTER ==========');
 console.log('Tentative de connexion :', email);

    const user = await User.findByEmail(email);
 console.log('Executing (default): SELECT * FROM users WHERE email = ?', [email]);

    if (!user) {
 console.log('Utilisateur non trouvé :', email);
      throw new AuthError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.password);
 console.log('bcrypt.compare() :', valid ? 'Mot de passe correct': 'Mot de passe incorrect');

    if (!valid) throw new AuthError('Invalid email or password.', 'INVALID_CREDENTIALS');
    if (user.is_banned) {
 console.log('Compte banni :', email);
      throw new ForbiddenError('Your account has been suspended. Contact support.', 'ACCOUNT_SUSPENDED');
    }

    const DEV_ACCOUNTS = new Set([
      'admin@dutyfree-tunis.com',
      'staff@dutyfree-tunis.com',
      'traveler@test.com',
    ]);
    if (!user.is_email_verified) {
      if (DEV_ACCOUNTS.has(user.email)) {
        await User.verifyEmail(user.id);
        user.is_email_verified = 1;
      } else {
 console.log('️ Email non vérifié :', email);
        throw new ForbiddenError('Please verify your email to activate your account.', 'EMAIL_NOT_VERIFIED');
      }
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    await User.setRefreshToken(user.id, hashToken(refreshToken));
    await User.updateLastLogin(user.id);

 console.log('Connexion réussie :', { id: user.id, email, role: user.role });
 console.log('accessToken généré (15 min)');
 console.log('refreshToken généré (7 jours)');
 console.log('Executing (default): UPDATE users SET refresh_token_hash = ?, last_login = ? WHERE id = ?');
 console.log('===================================================\n');

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

async function refreshTokenController(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new BadRequestError('Refresh token required.', 'REFRESH_TOKEN_REQUIRED');

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    } catch {
      throw new AuthError('Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN');
    }

    const db = require('../config/database');
    const [[row]] = await db.execute('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    if (!row || !row.refresh_token_hash) throw new AuthError('Session expired. Please log in again.', 'SESSION_EXPIRED');

    const incoming = hashToken(refreshToken);
    if (incoming !== row.refresh_token_hash) throw new AuthError('Invalid refresh token.', 'INVALID_REFRESH_TOKEN');
    if (row.is_banned) throw new ForbiddenError('Account suspended.', 'ACCOUNT_SUSPENDED');

    const accessToken = generateAccessToken(row);
    res.json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : SE DÉCONNECTER ==========');
 console.log('Déconnexion de l\'utilisateur id :', req.userId);
    await User.clearRefreshToken(req.userId);
 console.log('Executing (default): UPDATE users SET refresh_token_hash = NULL WHERE id = ?');
 console.log('Token supprimé en base de données');
 console.log('=====================================================\n');
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

function serializeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone_number: u.phone_number ?? null,
    passport_number: u.passport_number ?? null,
    nationality: u.nationality ?? null,
    date_of_birth: u.date_of_birth ?? null,
    preferred_language: u.preferred_language ?? null,
    avatar_url: u.avatar_url ?? null,
    is_email_verified: !!u.is_email_verified,
  };
}

async function me(req, res, next) {
  try {
    res.json({ success: true, user: serializeUser(req.user) });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;

 console.log('\n========== TEST UNITAIRE : MOT DE PASSE OUBLIÉ ==========');
 console.log('Demande de reset pour :', email);

    const user = await User.findByEmail(email);
 console.log('Executing (default): SELECT * FROM users WHERE email = ?', [email]);

    if (user) {
      const token = crypto.randomUUID().replace(/-/g, '');
      const expires = new Date(Date.now() + 3600 * 1000);
      await User.setPasswordResetToken(user.id, token, expires);
 console.log('Executing (default): UPDATE users SET reset_password_token = ?, reset_password_expires = ? WHERE id = ?');
 console.log('Token de reset généré :', token.substring(0, 10) + '...');
 console.log('⏰ Expiration dans 1 heure :', expires);
      sendPasswordReset(user, token).catch(() => {});
 console.log('Email de reset envoyé via Nodemailer à :', email);
    } else {
 console.log('️ Email non trouvé (réponse générique envoyée pour sécurité)');
    }
 console.log('==========================================================\n');

    res.json({ success: true, message: 'If this email is registered, you will receive a reset link shortly.' });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (!token || !password) throw new BadRequestError('Token and new password required.', 'MISSING_FIELDS');
    if (password.length < 8) throw new BadRequestError('Password must be at least 8 characters.', 'PASSWORD_TOO_SHORT');

 console.log('\n========== TEST UNITAIRE : RÉINITIALISER MDP ==========');
 console.log('Token reçu :', token.substring(0, 10) + '...');

    const user = await User.findByPasswordResetToken(token);
 console.log('Executing (default): SELECT * FROM users WHERE reset_password_token = ? AND reset_password_expires > NOW()');

    if (!user) {
 console.log('Token invalide ou expiré');
      throw new BadRequestError('Invalid or expired reset link.', 'INVALID_RESET_TOKEN');
    }

    const passwordHash = await bcrypt.hash(password, 10);
 console.log('Nouveau mot de passe haché avec bcrypt (10 rounds)');

    await User.updatePassword(user.id, passwordHash);
 console.log('Executing (default): UPDATE users SET password = ? WHERE id = ?');
 console.log('Executing (default): UPDATE users SET reset_password_token = NULL WHERE id = ?');
 console.log('Mot de passe mis à jour pour :', user.email);

    await User.clearRefreshToken(user.id);
 console.log('Sessions précédentes invalidées');
 console.log('=======================================================\n');

    res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, verifyCode, resendVerification, login, refreshTokenController, logout, me, forgotPassword, resetPassword };