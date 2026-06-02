/**
 * Category model - product categories (Perfumes, Liquor, etc.)
 */
const db = require('../config/database');

const Category = {
  async findAll() {
    const [rows] = await db.execute(
      `SELECT c.id, c.name, c.created_at,
              COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
       GROUP BY c.id, c.name, c.created_at
       ORDER BY c.name`
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await db.execute('SELECT * FROM categories WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByName(name) {
    const [rows] = await db.execute('SELECT * FROM categories WHERE name = ?', [name]);
    return rows[0] || null;
  },

  async create({ name }) {
    const [result] = await db.execute('INSERT INTO categories (name) VALUES (?)', [name]);
    return result.insertId;
  },

  async update(id, { name }) {
    await db.execute('UPDATE categories SET name = ? WHERE id = ?', [name, id]);
    return Category.findById(id);
  },

  async delete(id) {
    const [result] = await db.execute('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};

module.exports = Category;
