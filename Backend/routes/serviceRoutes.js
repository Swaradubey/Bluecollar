const express = require('express');
const router = express.Router();
const {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getPublicServices,
  getMyServices,
  createCustomerService,
  updateCustomerService,
  deleteCustomerService,
  approveService,
  rejectService,
} = require('../controllers/serviceController');
const { protect, admin } = require('../middleware/authMiddleware');

// Public route
router.get('/public', getPublicServices);

// Customer routes
router.get('/my-services', protect, getMyServices);
router.post('/customer', protect, createCustomerService);
router.put('/customer/:id', protect, updateCustomerService);
router.delete('/customer/:id', protect, deleteCustomerService);

// Admin routes
router.route('/')
  .get(protect, admin, getAllServices)
  .post(protect, admin, createService);

router.route('/:id')
  .get(getServiceById)
  .put(protect, admin, updateService)
  .delete(protect, admin, deleteService);

router.patch('/:id/approve', protect, admin, approveService);
router.patch('/:id/reject', protect, admin, rejectService);

module.exports = router;
