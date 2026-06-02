require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'duty_free_db',
    multipleStatements: true,
  });

  const sqlFile = path.join(__dirname, '../../database/seed_rich.sql');
  const sql = fs.readFileSync(sqlFile, 'utf8');

 console.log('Running rich seed...');
  await connection.query(sql);

  const [[{ products }]] = await connection.query('SELECT COUNT(*) as products FROM products');
  const [[{ categories }]] = await connection.query('SELECT COUNT(*) as categories FROM categories');
 console.log(`Done! ${products} products, ${categories} categories in database.`);

  await connection.end();
}

main().catch((err) => { console.error(err); process.exit(1); });
