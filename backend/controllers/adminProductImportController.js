'use strict';
const { parse } = require('csv-parse/sync');
const db = require('../config/database');
const { BadRequestError } = require('../utils/errors');

// ─────────────────────────────────────────────────────────────
// UC19 — IMPORT CSV PRODUITS
// ─────────────────────────────────────────────────────────────
async function importCsv(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : IMPORT CSV PRODUITS ==========');

    if (!req.file) {
 console.log('Aucun fichier CSV reçu');
      throw new BadRequestError('CSV file is required.', 'CSV_FILE_REQUIRED');
    }

 console.log('Fichier reçu :', req.file.originalname, '—', req.file.size, 'octets');

    const content = req.file.buffer.toString('utf8');
    let records;
    try {
      records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch (parseErr) {
 console.log('Erreur parsing CSV :', parseErr.message);
      throw new BadRequestError(`CSV parse error: ${parseErr.message}`, 'CSV_PARSE_ERROR');
    }

    if (!records.length) {
 console.log('Fichier CSV vide');
      throw new BadRequestError('CSV file is empty or has no data rows.', 'CSV_EMPTY');
    }

 console.log('Nombre de lignes détectées :', records.length);
 console.log('Colonnes détectées :', Object.keys(records[0]).join(', '));

    const required = ['name', 'price', 'category_id'];
    const missing = required.filter((col) => !Object.prototype.hasOwnProperty.call(records[0], col));
    if (missing.length) {
 console.log('Colonnes manquantes :', missing.join(', '));
      throw new BadRequestError(`CSV missing required columns: ${missing.join(', ')}`, 'CSV_MISSING_COLUMNS');
    }

    const inserted = [];
    const errors = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNum = i + 2;
      try {
        const name = (row.name || '').trim();
        if (!name) throw new Error('name is empty');
        const price = parseFloat(row.price);
        if (isNaN(price) || price < 0) throw new Error(`invalid price: ${row.price}`);
        const categoryId = parseInt(row.category_id, 10);
        if (!categoryId || categoryId < 1) throw new Error(`invalid category_id: ${row.category_id}`);

        const stock = parseInt(row.stock, 10) || 0;
        const sku = (row.sku || '').trim() || null;
        const ageRestricted = ['1', 'true', 'yes'].includes((row.age_restricted || '').toLowerCase()) ? 1 : 0;
        const isActive = ['0', 'false', 'no'].includes((row.is_active || '').toLowerCase()) ? 0 : 1;
        const description = (row.description || '').trim() || null;

 console.log(`Executing (default): INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

        const [result] = await db.execute(
          `INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [name, description, price, categoryId, stock, sku, ageRestricted, isActive]
        );

 console.log(`Produit inséré — ligne ${rowNum} :`, { id: result.insertId, name, price, stock });
        inserted.push({ row: rowNum, id: result.insertId, name });
      } catch (rowErr) {
 console.log(`Erreur ligne ${rowNum} :`, rowErr.message);
        errors.push({ row: rowNum, error: rowErr.message });
      }
    }

 console.log('\n Résultat import :');
 console.log('Produits insérés :', inserted.length);
 console.log('Erreurs :', errors.length);
 console.log('==========================================================\n');

    res.json({
      success: true,
      inserted: inserted.length,
      errors: errors.length,
      details: { inserted, errors },
    });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UC19 — EXPORT CSV PRODUITS
// ─────────────────────────────────────────────────────────────
async function exportCsv(req, res, next) {
  try {
 console.log('\n========== TEST UNITAIRE : EXPORT CSV PRODUITS ==========');
 console.log('Executing (default): SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.id');

    const [products] = await db.execute(
      `SELECT p.id, p.name, p.description, p.price, p.category_id, c.name AS category_name,
              p.stock, p.sku, p.age_restricted, p.is_active, p.created_at
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.id`
    );

 console.log('Trouvé', products.length, 'produit(s) à exporter');

    const headers = ['id', 'name', 'description', 'price', 'category_id', 'category_name', 'stock', 'sku', 'age_restricted', 'is_active', 'created_at'];

    const escape = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      headers.join(','),
      ...products.map((p) => headers.map((h) => escape(p[h])).join(',')),
    ];
    const csv = lines.join('\n');

 console.log('Fichier CSV généré —', products.length, 'lignes');
 console.log('==========================================================\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="products-export.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

async function downloadTemplate(_req, res, next) {
  try {
    const headers = ['name', 'description', 'price', 'category_id', 'stock', 'sku', 'age_restricted', 'is_active'];

    const sampleRows = [
      ['Chanel No 5 EDP 100ml', 'Iconic floral fragrance', '180.00', '1', '25', 'PERF-CHN5-100', 'false', 'true'],
      ['Johnnie Walker Black Label 1L', '12-year-old blended Scotch whisky', '95.50', '2', '40', 'WHK-JWBLK-1L', 'true', 'true'],
    ];

    const escape = (val) => {
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csv = '﻿' + [
      headers.join(','),
      ...sampleRows.map((row) => row.map(escape).join(',')),
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="products-import-template.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = { importCsv, exportCsv, downloadTemplate };