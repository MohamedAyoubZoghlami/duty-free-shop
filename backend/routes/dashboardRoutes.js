const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireAdmin, requireRole } = require('../middlewares/auth');

const router = express.Router();
router.use(authenticate);

// Sidebar badge counts — both admin and staff sidebars consume this.
router.get('/sidebar-counts', requireRole('admin', 'staff'), dashboardController.sidebarCounts);

// Everything else is admin-only.
router.use(requireAdmin);

router.get('/stats', dashboardController.getStats);
router.get('/most-reserved-products', dashboardController.mostReservedProducts);
router.get('/reservations-per-month', dashboardController.reservationsPerMonth);
router.get('/sales-simulation', dashboardController.salesSimulation);
router.get('/category-performance', dashboardController.categoryPerformance);
router.get('/recent-users', dashboardController.recentUsers);
router.get('/recent-reservations', dashboardController.recentReservations);

module.exports = router;
