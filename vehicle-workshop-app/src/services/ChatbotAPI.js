import api from '../config/api';

class ChatbotAPI {
  constructor() {
    this.messageHistory = [];
  }

  async sendMessage(message, userType = 'customer', userId = `user_${Date.now()}`) {
    const payload = {
      message: String(message || '').trim(),
      userType,
      userId,
      history: this.messageHistory.slice(-5),
    };

    const response = await api.post('/ai/chat', payload);
    const data = response.data || {};

    this.messageHistory.push({
      user: payload.message,
      bot: data.response || data.reply,
      intent: data.intent,
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      response: data.response || data.reply || 'No reply',
      intent: data.intent || 'diagnose_issue',
      confidence: typeof data.confidence === 'number' ? data.confidence : 0,
      entities: data.entities || [],
      language: data.language || 'en',
      vehicleDetected: data.vehicle_detected || data.vehicle_model || 'unknown',
      timestamp: data.timestamp || new Date().toISOString(),
    };
  }

  async healthCheck() {
    const response = await api.get('/ai/health');
    const data = response.data || {};
    return {
      success: response.status === 200,
      status: data.status || 'healthy',
      service: data.service || 'Vehicle Workshop AI Chatbot',
      timestamp: data.timestamp || new Date().toISOString(),
    };
  }

  clearMessageHistory() {
    this.messageHistory = [];
  }
}

export default ChatbotAPI;
