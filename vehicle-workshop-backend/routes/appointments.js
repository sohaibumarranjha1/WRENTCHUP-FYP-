const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');

const router = express.Router();

// Create appointment
router.post('/', authMiddleware, roleMiddleware(['customer']), appointmentController.create);

// Get all appointments (admin)
router.get('/', authMiddleware, roleMiddleware(['admin']), appointmentController.getAll);

// Get customer's appointments
router.get('/customer', authMiddleware, roleMiddleware(['customer']), appointmentController.getByCustomer);

// Get mechanic's appointments
router.get('/mechanic', authMiddleware, roleMiddleware(['mechanic']), appointmentController.getByMechanic);

// Update appointment
router.put('/:id', authMiddleware, appointmentController.update);

// Delete appointment
router.delete('/:id', authMiddleware, appointmentController.delete);

module.exports = router;
