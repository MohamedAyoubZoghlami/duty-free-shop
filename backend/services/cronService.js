'use strict';
const cron = require('node-cron');
const Reservation = require('../models/Reservation');

const startCronJobs = () => {
  // Every hour: expire overdue reservations
  cron.schedule('0 * * * *', async () => {
    try {
      const count = await Reservation.expireOldReservations();
 if (count > 0) console.log(`[Cron] Expired ${count} reservation(s)`);
    } catch (err) {
 console.error('[Cron] Error expiring reservations:', err.message);
    }
  });

 console.log('[Cron] Jobs scheduled (expiry: every hour)');
};

module.exports = { startCronJobs };
