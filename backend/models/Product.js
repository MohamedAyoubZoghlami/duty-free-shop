/**
 * Product model - duty free products
 */
const db = require('../config/database');

const Product = {
  /**
   * Paginated list with optional filters.
   * @param {Object} filters
   * @param {number}  [filters.page=1]
   * @param {number}  [filters.limit]
   * @param {number}  [filters.offset]      - used if page not given
   * @param {number}  [filters.category_id]
   * @param {string}  [filters.search]
   * @param {boolean} [filters.adminView]   - if false, only active products
   */
  async findAll(filters = {}) {
    const { category_id, search, adminView, sort } = filters;

    const SORT_MAP = {
      name_asc:   'p.name ASC',
      name_desc:  'p.name DESC',
      price_asc:  'p.price ASC',
      price_desc: 'p.price DESC',
    };
    const orderBy = SORT_MAP[sort] || 'p.name ASC';

    // Pagination: prefer page/limit, fall back to raw offset/limit
    const limit = filters.limit ? Number(filters.limit) : null;
    const page = filters.page ? Number(filters.page) : null;
    const offset = page && limit ? (page - 1) * limit
                 : filters.offset ? Number(filters.offset)
                 : null;

    let where = 'WHERE 1=1';
    const params = [];

    if (!adminView) {
      where += ' AND p.is_active = 1';
    }
    if (category_id) {
      where += ' AND p.category_id = ?';
      params.push(category_id);
    }
    if (search) {
      where += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) AS total FROM products p ${where}`,
      params
    );

    let sql = `
      SELECT p.id, p.name, p.description, p.price, p.image, p.category_id, p.stock,
             p.sku, p.age_restricted, p.is_active, p.reorder_level, p.created_at,
             c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${where}
      ORDER BY ${orderBy}
    `;
    const queryParams = [...params];

    if (limit !== null) {
      sql += ' LIMIT ?';
      queryParams.push(limit);
    }
    if (offset !== null) {
      sql += ' OFFSET ?';
      queryParams.push(offset);
    }

    const [rows] = await db.execute(sql, queryParams);

    // Return pagination envelope when paginated
    if (limit !== null) {
      return {
        products: rows,
        total,
        page: page || 1,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }
    return rows;
  },

  async findById(id) {
    const [rows] = await db.execute(
      `SELECT p.*, c.name AS category_name FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ name, description, price, image, category_id, stock, sku, age_restricted, is_active }) {
    const [result] = await db.execute(
      `INSERT INTO products (name, description, price, image, category_id, stock, sku, age_restricted, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        description || null,
        price,
        image || null,
        category_id,
        stock ?? 0,
        sku || null,
        age_restricted ? 1 : 0,
        is_active !== false ? 1 : 0,
      ]
    );
    return result.insertId;
  },

  async update(id, data) {
    const fields = [];
    const values = [];
    const allowed = ['name', 'description', 'price', 'image', 'category_id', 'stock', 'sku', 'age_restricted', 'is_active', 'reorder_level'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        // Normalise booleans stored as TINYINT
        if (key === 'age_restricted' || key === 'is_active') {
          values.push(data[key] ? 1 : 0);
        } else {
          values.push(data[key]);
        }
      }
    }
    if (fields.length === 0) return Product.findById(id);
    values.push(id);
    await db.execute(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);
    return Product.findById(id);
  },

  async updateStock(id, delta) {
    await db.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [delta, id]);
    return Product.findById(id);
  },

  async delete(id) {
    const [result] = await db.execute('DELETE FROM products WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};

module.exports = Product;
