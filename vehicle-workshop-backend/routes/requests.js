const express = require('express');
const requestController = require('../controllers/requestController');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');

const router = express.Router();

// Protected routes - customer creates request
router.post('/', authMiddleware, roleMiddleware(['customer']), requestController.create);

// Get all open requests (visible to mechanics)
router.get('/', authMiddleware, requestController.getAll);

// Get customer's requests
router.get('/my-requests', authMiddleware, roleMiddleware(['customer']), requestController.getByCustomer);

// Get request by ID with bids
router.get('/:id', authMiddleware, requestController.getById);

// Delete request
router.delete('/:id', authMiddleware, requestController.delete);

module.exports = router;
