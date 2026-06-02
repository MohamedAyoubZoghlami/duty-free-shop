/**
 * MySQL database connection pool
 * Uses mysql2 for promise-based queries
 */
const mysql = require('mysql2/promise');
const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;

const pool = mysql.createPool({
  host: DB_HOST || 'localhost',
  user: DB_USER || 'root',
  password: DB_PASSWORD || '',
  database: DB_NAME || 'duty_free_db',
  port: DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return DATE/DATETIME columns as plain strings (YYYY-MM-DD / YYYY-MM-DD HH:MM:SS)
  // instead of JavaScript Date objects — prevents timezone shift and "Invalid Date" bugs
  dateStrings: true,
});

// Test connection on load (skipped under NODE_ENV=test so unit tests don't
// require a live database and don't produce noisy connection errors).
if (process.env.NODE_ENV !== 'test') {
  pool.getConnection()
    .then((conn) => {
 console.log('MySQL connected');
      conn.release();
    })
    .catch((err) => {
 console.error('MySQL connection error:', err.message);
    });
}

module.exports = pool;
