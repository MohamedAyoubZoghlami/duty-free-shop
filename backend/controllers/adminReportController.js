'use strict';
const db = require('../config/database');

async function salesReport(req, res, next) {
  try {
    const { from, to, format } = req.query;

    let where = "WHERE r.status != 'cancelled'";
    const params = [];

    if (from) {
      where += ' AND r.reservation_date >= ?';
      params.push(from);
    }
    if (to) {
      where += ' AND r.reservation_date <= ?';
      params.push(to + ' 23:59:59');
    }

    const [[totals]] = await db.execute(
      `SELECT
         COUNT(*) AS total_reservations,
         SUM(r.total_amount) AS total_revenue,
         AVG(r.total_amount) AS avg_order_value,
         COUNT(CASE WHEN r.status = 'collected' THEN 1 END) AS collected_count,
         COUNT(CASE WHEN r.status = 'pending' THEN 1 END) AS pending_count,
         COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END) AS confirmed_count
       FROM reservations r ${where}`,
      params
    );

    const [[{ total_items }]] = await db.execute(
      `SELECT COALESCE(SUM(ri.quantity), 0) AS total_items
       FROM reservation_items ri
       JOIN reservations r ON ri.reservation_id = r.id
       ${where}`,
      params
    );

    const [byDay] = await db.execute(
      `SELECT DATE(r.reservation_date) AS date,
              COUNT(*) AS reservations,
              SUM(r.total_amount) AS revenue
       FROM reservations r ${where}
       GROUP BY DATE(r.reservation_date)
       ORDER BY date ASC`,
      params
    );

    const [topProducts] = await db.execute(
      `SELECT p.id, p.name, p.sku,
              c.name AS category_name,
              SUM(ri.quantity) AS total_sold,
              SUM(ri.quantity * ri.unit_price) AS total_revenue
       FROM reservation_items ri
       JOIN reservations r ON ri.reservation_id = r.id
       JOIN products p ON ri.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       ${where}
       GROUP BY p.id, p.name, p.sku, c.name
       ORDER BY total_sold DESC
       LIMIT 10`,
      params
    );

    const stats = {
      period: { from: from || null, to: to || null },
      totals: {
        total_reservations: totals.total_reservations,
        total_revenue: totals.total_revenue ? parseFloat(totals.total_revenue) : 0,
        avg_order_value: totals.avg_order_value ? parseFloat(totals.avg_order_value) : 0,
        total_items: parseInt(total_items, 10) || 0,
        collected: totals.collected_count,
        pending: totals.pending_count,
        confirmed: totals.confirmed_count,
      },
      byDay,
      topProducts,
    };

    if (format === 'csv') {
      const escape = (val) => {
        if (val === null || val === undefined) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const lines = [
        'date,reservations,revenue',
        ...byDay.map((row) => [escape(row.date), escape(row.reservations), escape(row.revenue)].join(',')),
      ];
      const csv = lines.join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="sales-report.csv"');
      return res.send(csv);
    }

    res.json({ success: true, ...stats });
  } catch (err) {
    next(err);
  }
}

async function lowStock(req, res, next) {
  try {
    const [products] = await db.execute(
      `SELECT p.id, p.name, p.sku, p.image, p.stock, p.reorder_level,
              c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.stock <= COALESCE(p.reorder_level, 5)
         AND p.is_active = 1
       ORDER BY p.stock ASC`
    );

    res.json({ success: true, products, count: products.length });
  } catch (err) {
    next(err);
  }
}

module.exports = { salesReport, lowStock };
