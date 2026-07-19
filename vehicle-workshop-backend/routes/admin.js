const express = require('express');
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');

const router = express.Router();

router.get('/stats', authMiddleware, roleMiddleware(['admin']), adminController.getDashboardStats);

// Get all users
router.get('/users', authMiddleware, roleMiddleware(['admin']), adminController.getAllUsers);

// Get users by role
router.get('/users/:role', authMiddleware, roleMiddleware(['admin']), adminController.getUsersByRole);

// Delete user
router.delete('/users/:id', authMiddleware, roleMiddleware(['admin']), adminController.deleteUser);

// Update user account status
router.put('/users/:id/status', authMiddleware, roleMiddleware(['admin']), adminController.updateUserStatus);

// Workshop owners list (mechanics)
router.get('/workshops', authMiddleware, roleMiddleware(['admin']), adminController.getWorkshops);

// Update workshop status
router.put('/workshops/:id/status', authMiddleware, roleMiddleware(['admin']), adminController.updateWorkshopStatus);

// Get complaints
router.get('/complaints', authMiddleware, roleMiddleware(['admin']), adminController.getComplaints);

// Update complaint status
router.put('/complaints/:id', authMiddleware, roleMiddleware(['admin']), adminController.updateComplaintStatus);

// Reviews moderation
router.get('/reviews', authMiddleware, roleMiddleware(['admin']), adminController.getReviews);
router.delete('/reviews/:id', authMiddleware, roleMiddleware(['admin']), adminController.deleteReview);

// Settings
router.get('/settings', authMiddleware, roleMiddleware(['admin']), adminController.getSettings);
router.put('/settings', authMiddleware, roleMiddleware(['admin']), adminController.updateSettings);

// Admin actions
router.post('/actions/clear-cache', authMiddleware, roleMiddleware(['admin']), adminController.clearCache);
router.post('/actions/backup', authMiddleware, roleMiddleware(['admin']), adminController.backupSystem);
router.get('/actions/export', authMiddleware, roleMiddleware(['admin']), adminController.exportData);

module.exports = router;
