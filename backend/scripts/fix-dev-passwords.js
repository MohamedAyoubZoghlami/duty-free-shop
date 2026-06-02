'use strict';
/**
 * fix-dev-passwords.js
 * Resets the dev account passwords to match the quick-login buttons.
 * Run once: node scripts/fix-dev-passwords.js
 */
const bcrypt = require('bcryptjs');
const db = require('../config/database');

const ACCOUNTS = [
  { email: 'admin@dutyfree-tunis.com',  password: 'Admin123!' },
  { email: 'staff@dutyfree-tunis.com',  password: 'Staff123!' },
  { email: 'traveler@test.com',         password: 'Traveler123!' },
];

(async () => {
 console.log('Fixing dev account passwords...\n');
  for (const acc of ACCOUNTS) {
    const hash = await bcrypt.hash(acc.password, 10);
    const [result] = await db.execute(
      'UPDATE users SET password = ? WHERE email = ?',
      [hash, acc.email]
    );
    if (result.affectedRows === 0) {
 console.log(`${acc.email} — not found (run seed.sql first)`);
    } else {
 console.log(`${acc.email} → password set to "${acc.password}"`);
    }
  }
 console.log('\nDone. Quick login should now work.');
  process.exit(0);
})().catch((err) => {
 console.error('Error:', err.message);
  process.exit(1);
});
