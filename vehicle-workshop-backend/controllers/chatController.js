const Chat = require('../models/Chat');
const axios = require('axios');
const config = require('../config/env');

const chatController = {
  // Send chat message (to AI)
  send: async (req, res) => {
    try {
      const userId = req.user.id;
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message required' });
      }

      // Save user message to database
      const savedMessage = await Chat.create(userId, message, 'user');

      // TODO: Call your trained AI model here
      // For now, return placeholder
      const aiResponse = `AI Response: I received "${message}" - placeholder response waiting for trained model`;

      // Update with AI response
      const updatedChat = await Chat.updateResponse(savedMessage.id, aiResponse);

      return res.status(201).json({
        message: 'Chat saved',
        chat: updatedChat,
      });
    } catch (error) {
      console.error('Chat error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get chat history
  getHistory: async (req, res) => {
    try {
      const userId = req.user.id;
      const history = await Chat.getByUserId(userId);
      return res.status(200).json(history);
    } catch (error) {
      console.error('Get chat history error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get all chats (admin)
  getAll: async (req, res) => {
    try {
      const chats = await Chat.getAll();
      return res.status(200).json(chats);
    } catch (error) {
      console.error('Get all chats error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = chatController;
