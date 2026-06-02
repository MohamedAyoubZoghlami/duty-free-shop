'use strict';
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const User = require('../models/User');
const { BadRequestError } = require('../utils/errors');
const { deleteUploadedFile, AVATARS_DIR } = require('../middlewares/upload');

/**
 * POST /api/admin/uploads/product-image
 * Admin-only. Stores the uploaded image at /uploads/products/<uuid>.<ext> and
 * returns the public URL. The admin form then writes that URL into the
 * `products.image` column on save.
 */
async function uploadProductImage(req, res, next) {
  try {
    if (!req.file) throw new BadRequestError('No image uploaded.', 'NO_IMAGE');
    const publicUrl = `/uploads/products/${req.file.filename}`;
    res.status(201).json({ success: true, url: publicUrl, filename: req.file.filename });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/users/me/avatar
 * Authenticated user. Pipes the uploaded image through sharp:
 *   - resize to 256x256 (cover, center crop)
 *   - convert to WebP at quality 82
 *   - written to /uploads/avatars/<uuid>.webp
 * Persists the public URL to users.avatar_url and deletes the previous file
 * if one existed. The temp file multer wrote is removed after re-encoding.
 */
async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) throw new BadRequestError('No image uploaded.', 'NO_IMAGE');

    const previous = await User.getAvatarUrl(req.userId);

    const tempPath = req.file.path;
    const baseName = path.parse(req.file.filename).name;
    const finalName = `${baseName}.webp`;
    const finalPath = path.join(AVATARS_DIR, finalName);

    await sharp(tempPath)
      .resize(256, 256, { fit: 'cover', position: 'centre' })
      .webp({ quality: 82 })
      .toFile(finalPath);

    // Remove the original multer-written file (different extension)
    fs.promises.unlink(tempPath).catch(() => {});

    const publicUrl = `/uploads/avatars/${finalName}`;
    const user = await User.updateAvatar(req.userId, publicUrl);

    if (previous && previous !== publicUrl) deleteUploadedFile(previous);

    res.status(201).json({ success: true, url: publicUrl, user });
  } catch (err) {
    // Best-effort cleanup if sharp pipeline failed mid-flight
    if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
    next(err);
  }
}

/**
 * DELETE /api/users/me/avatar
 * Removes the user's avatar (file + DB column).
 */
async function deleteAvatar(req, res, next) {
  try {
    const previous = await User.getAvatarUrl(req.userId);
    if (previous) deleteUploadedFile(previous);
    const user = await User.updateAvatar(req.userId, null);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadProductImage, uploadAvatar, deleteAvatar };
