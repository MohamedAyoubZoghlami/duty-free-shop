'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { BadRequestError } = require('../utils/errors');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');
const PRODUCTS_DIR = path.join(UPLOADS_ROOT, 'products');
const AVATARS_DIR = path.join(UPLOADS_ROOT, 'avatars');

// Ensure upload directories exist at boot
for (const dir of [UPLOADS_ROOT, PRODUCTS_DIR, AVATARS_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const imageFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
    return cb(new BadRequestError('Only JPG, PNG, and WEBP images are allowed.', 'INVALID_IMAGE_TYPE'));
  }
  cb(null, true);
};

const makeStorage = (dir) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const id = crypto.randomUUID();
      cb(null, `${id}${ext}`);
    },
  });

// 2 MB max for product images
const productUpload = multer({
  storage: makeStorage(PRODUCTS_DIR),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: imageFilter,
});

// 8 MB raw cap for avatars (pre-resize). Sharp resizes to 256x256 WebP, so the
// final stored file is ≤30KB regardless. The high upload ceiling is just so
// phone photos (typically 3-6 MB) don't bounce.
const avatarUpload = multer({
  storage: makeStorage(AVATARS_DIR),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: imageFilter,
});

/**
 * Safely delete a previously-uploaded file given its public path (e.g.
 * "/uploads/avatars/abc.png"). Only deletes files inside UPLOADS_ROOT — any
 * path that resolves outside the uploads directory is ignored to prevent
 * directory-traversal abuse.
 */
function deleteUploadedFile(publicPath) {
  if (!publicPath || typeof publicPath !== 'string') return;
  if (!publicPath.startsWith('/uploads/')) return;
  const relative = publicPath.replace(/^\/uploads\//, '');
  const absolute = path.resolve(UPLOADS_ROOT, relative);
  if (!absolute.startsWith(UPLOADS_ROOT + path.sep)) return;
  fs.promises.unlink(absolute).catch(() => {});
}

module.exports = {
  productUpload,
  avatarUpload,
  deleteUploadedFile,
  UPLOADS_ROOT,
  PRODUCTS_DIR,
  AVATARS_DIR,
};
