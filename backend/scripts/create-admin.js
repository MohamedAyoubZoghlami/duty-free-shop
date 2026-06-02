/**
 * One-time script to create admin user
 * Run: node scripts/create-admin.js
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const defaultAdmin = {
  name: 'Admin',
  email: 'admin@dutyfree.tn',
  password: 'admin123',
  role: 'admin',
};

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'duty_free_db',
  });
  const hash = await bcrypt.hash(defaultAdmin.password, 10);
  await connection.execute(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password), role = "admin"',
    [defaultAdmin.name, defaultAdmin.email, hash, defaultAdmin.role]
  );
 console.log('Admin user ready. Log in with:');
 console.log('Email: '+ defaultAdmin.email);
 console.log('Password: '+ defaultAdmin.password);
  await connection.end();
}

main().catch((err) => {
 console.error(err);
  process.exit(1);
});
