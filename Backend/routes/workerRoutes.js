const express = require('express');
const router = express.Router();

const {
    getAllWorkers,
    getWorkerById,
    getTopRatedWorkers,
    createWorker,
    updateWorker,
    deleteWorker,
} = require('../controllers/workerController');

const { protect, optionalProtect } = require('../middleware/authMiddleware');

router.get('/top-rated', getTopRatedWorkers);
router.get('/', optionalProtect, getAllWorkers);
router.post('/', protect, createWorker);

// Edit worker
router.put('/:id', protect, updateWorker);

// Delete worker
router.delete('/:id', protect, deleteWorker);

// Keep this last
router.get('/:id', getWorkerById);

module.exports = router;