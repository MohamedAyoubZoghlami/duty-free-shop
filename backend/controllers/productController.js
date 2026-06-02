'use strict';
const Product = require('../models/Product');
const db = require('../config/database');
const { NotFoundError } = require('../utils/errors');

// ─────────────────────────────────────────────────────────────
// UC5 — PARCOURIR LE CATALOGUE
// ─────────────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const { category_id, search, limit, offset, page, sort } = req.query;
    const adminView = ['admin', 'staff'].includes(req.user?.role);

 console.log('\n========== TEST UNITAIRE : PARCOURIR CATALOGUE ==========');
 console.log('Filtres reçus :', {
      category_id: category_id || 'toutes',
      search: search || 'aucune',
      page: page || 1,
      sort: sort || 'défaut',
    });
 console.log(`Executing (default): SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id${category_id ? 'WHERE p.category_id = ?': ''}${search ? 'AND p.name LIKE ?': ''} ORDER BY ... LIMIT ? OFFSET ?`);

    const result = await Product.findAll({
      category_id: category_id || undefined,
      search: search || undefined,
      limit: limit ? Number(limit) : 20,
      page: page ? Number(page) : 1,
      offset: offset ? Number(offset) : undefined,
      sort: sort || undefined,
      adminView,
    });

    const count = result?.products?.length ?? result?.length ?? 0;
 console.log('Trouvé', result?.total ?? count, 'produit(s)');
 console.log('==========================================================\n');

    if (result && result.products) {
      res.json({ success: true, ...result });
    } else {
      res.json({ success: true, products: result, total: result.length });
    }
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC6 — CONSULTER UNE FICHE PRODUIT
// ─────────────────────────────────────────────────────────────
async function getById(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : FICHE PRODUIT ==========');
 console.log('Executing (default): SELECT * FROM products WHERE id = ?', [req.params.id]);

    const product = await Product.findById(req.params.id);
    if (!product) {
 console.log('Produit non trouvé — id :', req.params.id);
      throw new NotFoundError('Product not found.', 'PRODUCT_NOT_FOUND');
    }

 console.log('Produit trouvé :', { id: product.id, name: product.name, price: product.price, stock: product.stock });
 console.log('====================================================\n');

    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC19 — CRÉER UN PRODUIT (ADMIN)
// ─────────────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const { name, description, price, image, category_id, stock, sku, age_restricted, is_active } = req.body;

 console.log('\n========== TEST UNITAIRE : CRÉER UN PRODUIT ==========');
 console.log('Données reçues :', { name, price, category_id, stock });
 console.log('Executing (default): INSERT INTO products (name, description, price, image, category_id, stock, sku, age_restricted, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');

    const id = await Product.create({
      name,
      description,
      price: parseFloat(price),
      image,
      category_id,
      stock: stock ?? 0,
      sku: sku || null,
      age_restricted: !!age_restricted,
      is_active: is_active !== false,
    });

    const product = await Product.findById(id);
 console.log('Produit créé :', { id: product.id, name: product.name, price: product.price, stock: product.stock });
 console.log('=======================================================\n');

    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC19 — MODIFIER UN PRODUIT (ADMIN)
// ─────────────────────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const { name, description, price, image, category_id, stock, sku, age_restricted, is_active, reorder_level } = req.body;

 console.log('\n========== TEST UNITAIRE : MODIFIER UN PRODUIT ==========');
 console.log('Executing (default): SELECT * FROM products WHERE id = ?', [req.params.id]);

    const data = {};
    if (name !== undefined)           data.name = name;
    if (description !== undefined)    data.description = description;
    if (price !== undefined)          data.price = parseFloat(price);
    if (image !== undefined)          data.image = image;
    if (category_id !== undefined)    data.category_id = category_id;
    if (stock !== undefined)          data.stock = parseInt(stock, 10);
    if (sku !== undefined)            data.sku = sku || null;
    if (age_restricted !== undefined) data.age_restricted = !!age_restricted;
    if (is_active !== undefined)      data.is_active = !!is_active;
    if (reorder_level !== undefined)  data.reorder_level = parseInt(reorder_level, 10);

 console.log('Champs à mettre à jour :', data);
 console.log('Executing (default): UPDATE products SET ? WHERE id = ?');

    const product = await Product.update(req.params.id, data);
    if (!product) {
 console.log('Produit non trouvé — id :', req.params.id);
      throw new NotFoundError('Product not found.', 'PRODUCT_NOT_FOUND');
    }

 console.log('Produit mis à jour :', { id: product.id, name: product.name, stock: product.stock });
 console.log('==========================================================\n');

    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC19 — SUPPRIMER UN PRODUIT (ADMIN)
// ─────────────────────────────────────────────────────────────
async function remove(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : SUPPRIMER UN PRODUIT ==========');
 console.log('Executing (default): DELETE FROM products WHERE id = ?', [req.params.id]);

    const deleted = await Product.delete(req.params.id);
    if (!deleted) {
 console.log('Produit non trouvé — id :', req.params.id);
      throw new NotFoundError('Product not found.', 'PRODUCT_NOT_FOUND');
    }

 console.log('Produit supprimé — id :', req.params.id);
 console.log('===========================================================\n');

    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
}

async function bestSellers(req, res, next) {
  try {
    const [products] = await db.execute(
      `SELECT p.id, p.name, p.price, p.image, p.stock, p.sku,
              c.name AS category_name,
              SUM(ri.quantity) AS total_sold
       FROM reservation_items ri
       JOIN reservations r ON ri.reservation_id = r.id
       JOIN products p ON ri.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE r.status != 'cancelled' AND p.is_active = 1
       GROUP BY p.id, p.name, p.price, p.image, p.stock, p.sku, c.name
       ORDER BY total_sold DESC
       LIMIT 8`
    );
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
}

async function newArrivals(req, res, next) {
  try {
    const [products] = await db.execute(
      `SELECT p.id, p.name, p.price, p.image, p.stock, p.sku, p.created_at,
              c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1
       ORDER BY p.created_at DESC
       LIMIT 8`
    );
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
}

async function searchSuggest(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ success: true, suggestions: [] });

    const [rows] = await db.execute(
      `SELECT id, name FROM products WHERE name LIKE ? AND is_active = 1 ORDER BY name ASC LIMIT 8`,
      [`%${q}%`]
    );
    res.json({ success: true, suggestions: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove, bestSellers, newArrivals, searchSuggest };