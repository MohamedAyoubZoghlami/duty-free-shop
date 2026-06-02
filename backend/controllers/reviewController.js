'use strict';
const db = require('../config/database');
const { BadRequestError, NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors');

async function getForProduct(req, res, next) {
  try {
    const productId = parseInt(req.params.productId, 10);
    if (!productId || productId < 1) throw new BadRequestError('Invalid product ID.', 'INVALID_PRODUCT_ID');

    const [rows] = await db.execute(
      `SELECT pr.id, u.name AS user_name, pr.rating, pr.comment, pr.created_at
       FROM product_reviews pr
       JOIN users u ON pr.user_id = u.id
       WHERE pr.product_id = ?
       ORDER BY pr.created_at DESC`,
      [productId]
    );

    const totalReviews = rows.length;
    const avgRating = totalReviews > 0
      ? Math.round((rows.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
      : 0;

    res.json({ success: true, reviews: rows, avgRating, totalReviews });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const productId = parseInt(req.params.productId, 10);
    if (!productId || productId < 1) throw new BadRequestError('Invalid product ID.', 'INVALID_PRODUCT_ID');

    const { rating, comment } = req.body;
    const ratingNum = parseInt(rating, 10);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      throw new BadRequestError('Rating must be between 1 and 5.', 'INVALID_RATING');
    }

    try {
      const [result] = await db.execute(
        `INSERT INTO product_reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)`,
        [req.userId, productId, ratingNum, comment || null]
      );

      const [[review]] = await db.execute(
        `SELECT pr.id, u.name AS user_name, pr.rating, pr.comment, pr.created_at
         FROM product_reviews pr
         JOIN users u ON pr.user_id = u.id
         WHERE pr.id = ?`,
        [result.insertId]
      );

      res.status(201).json({ success: true, review });
    } catch (dbErr) {
      if (dbErr.code === 'ER_DUP_ENTRY') {
        throw new ConflictError('You have already reviewed this product.', 'REVIEW_ALREADY_EXISTS');
      }
      throw dbErr;
    }
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || id < 1) throw new BadRequestError('Invalid review ID.', 'INVALID_REVIEW_ID');

    const [[review]] = await db.execute(
      'SELECT id, user_id FROM product_reviews WHERE id = ?',
      [id]
    );
    if (!review) throw new NotFoundError('Review not found.', 'REVIEW_NOT_FOUND');

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && review.user_id !== req.userId) {
      throw new ForbiddenError('Access denied. You can only delete your own reviews.', 'REVIEW_NOT_OWNER');
    }

    await db.execute('DELETE FROM product_reviews WHERE id = ?', [id]);
    res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getForProduct, create, remove };
