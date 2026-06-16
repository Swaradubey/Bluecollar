const express = require('express');
const router = express.Router();
const {
  login,
  forgotPassword,
  resetPassword,
  getDashboardStats,
  getWorkers,
  getBookings,
  getBookingById,
  updateBookingStatus,
  getCategories,
  getBookingsOverview,
  getPendingVerifications,
  approveWorker,
  rejectWorker,
  createWorker,
  updateWorker,
  deleteWorker,
  exportReport,
  getTracking,
} = require('../controllers/adminController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/dashboard-stats', protect, admin, getDashboardStats);
router.get('/dashboard/stats', protect, admin, getDashboardStats);
router.get('/dashboard/bookings-overview', protect, admin, getBookingsOverview);
router.get('/dashboard/export-report', protect, admin, exportReport);
router.get('/workers', protect, admin, getWorkers);
router.get('/workers/pending-verifications', protect, admin, getPendingVerifications);
router.post('/workers', protect, admin, createWorker);
router.patch('/workers/:id/approve', protect, admin, approveWorker);
router.patch('/workers/:id/reject', protect, admin, rejectWorker);
router.put('/workers/:id', protect, admin, updateWorker);
router.delete('/workers/:id', protect, admin, deleteWorker);
router.get('/bookings', protect, admin, getBookings);
router.get('/bookings/:id', protect, admin, getBookingById);
router.patch('/bookings/:id/status', protect, admin, updateBookingStatus);
router.get('/categories', protect, admin, getCategories);
router.get('/tracking', protect, admin, getTracking);

module.exports = router;
