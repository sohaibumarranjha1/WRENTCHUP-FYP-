const express = require('express');
const axios = require('axios');

const router = express.Router();

// Proxy chat messages to the local model service (Wrentchup)
// Default to the model service port (5001). Set WRENTCHUP_URL to override.
const MODEL_BASE = process.env.WRENTCHUP_URL || 'http://localhost:5001';

router.post('/chat', async (req, res) => {
  try {
    const payload = req.body || {};
    // The Wrentchup backend expects { message, userType, userId, history }
    const resp = await axios.post(`${MODEL_BASE}/api/chat/message`, payload, { timeout: 30000 });
    return res.status(resp.status).json(resp.data);
  } catch (err) {
    console.error('AI proxy error:', err?.response?.data || err.message || err);
    const status = err.response?.status || 500;
    return res.status(status).json({ error: 'AI service error', detail: err.message });
  }
});

// Health check passthrough
router.get('/health', async (req, res) => {
  try {
    const resp = await axios.get(`${MODEL_BASE}/health`, { timeout: 5000 });
    return res.status(resp.status).json(resp.data);
  } catch (err) {
    return res.status(500).json({ status: 'unavailable', error: err.message });
  }
});

module.exports = router;
