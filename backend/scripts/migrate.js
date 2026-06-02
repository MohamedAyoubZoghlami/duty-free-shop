'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'duty_free_db',
    port: process.env.DB_PORT || 3306,
    multipleStatements: false,
    dateStrings: true,
  });

 console.log('Connected to database. Running migrations...\n');

  const steps = [
    {
      name: 'Create product_reviews table',
      sql: `CREATE TABLE IF NOT EXISTS product_reviews (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment TEXT DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        UNIQUE KEY uk_user_product (user_id, product_id),
        INDEX idx_product (product_id),
        INDEX idx_rating (rating)
      )`,
    },
    {
      name: 'Add avatar_url column to users',
      sql: `ALTER TABLE users
            ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500) DEFAULT NULL AFTER preferred_language`,
    },
    {
      name: 'Add email_verification_expires column to users',
      sql: `ALTER TABLE users
            ADD COLUMN IF NOT EXISTS email_verification_expires DATETIME DEFAULT NULL
            AFTER email_verification_token`,
    },
  ];

  for (const step of steps) {
    try {
      await connection.execute(step.sql);
 console.log(`[OK] ${step.name}`);
    } catch (err) {
 console.error(`[FAIL] ${step.name}: ${err.message}`);
    }
  }

  await connection.end();
 console.log('\nMigration complete.');
}

run().catch((err) => {
 console.error('Migration failed:', err.message);
  process.exit(1);
});
