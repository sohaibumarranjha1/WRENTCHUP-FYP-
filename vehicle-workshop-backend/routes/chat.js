const express = require('express');
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');

const router = express.Router();

// Send message to AI
router.post('/send', authMiddleware, chatController.send);

// Get chat history
router.get('/history', authMiddleware, chatController.getHistory);

// Get all chats (admin)
router.get('/', authMiddleware, roleMiddleware(['admin']), chatController.getAll);

module.exports = router;
