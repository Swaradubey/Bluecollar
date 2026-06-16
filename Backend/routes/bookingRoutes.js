const express = require('express');
const router = express.Router();
const { createBooking, getAllBookings, updateWorkerLocation } = require('../controllers/bookingController');
const { getTrackingDetails } = require('../controllers/trackingController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getAllBookings)
  .post(optionalProtect, createBooking);

router.get('/:bookingId/tracking', protect, getTrackingDetails);
router.patch('/:bookingId/location', updateWorkerLocation);

module.exports = router;

