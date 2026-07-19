const express = require('express');
const bidController = require('../controllers/bidController');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');

const router = express.Router();

// Mechanic creates bid
router.post('/', authMiddleware, roleMiddleware(['mechanic']), bidController.create);

// Get bids for a request
router.get('/request/:requestId', authMiddleware, bidController.getByRequest);

// Get mechanic's bids
router.get('/mechanic/my-bids', authMiddleware, roleMiddleware(['mechanic']), bidController.getByMechanic);

// Update bid
router.put('/:id', authMiddleware, roleMiddleware(['mechanic']), bidController.update);

// Accept bid
router.post('/:id/accept', authMiddleware, roleMiddleware(['customer']), bidController.accept);

// Reject bid
router.post('/:id/reject', authMiddleware, roleMiddleware(['customer']), bidController.reject);

// Delete bid
router.delete('/:id', authMiddleware, bidController.delete);

module.exports = router;
