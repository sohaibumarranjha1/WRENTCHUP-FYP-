/**
 * Vehicle Workshop AI Chatbot - React Native (Expo) Integration
 * API client for communicating with the Python backend
 */

export class ChatbotAPI {
  constructor(baseURL = 'http://localhost:5000') {
    this.baseURL = baseURL;
    this.timeout = 10000; // 10 second timeout
    this.messageHistory = [];
  }

  /**
   * Set API base URL (useful for production)
   * @param {string} url - Base URL of the API
   */
  setBaseURL(url) {
    this.baseURL = url;
  }

  /**
   * Send a single message to the chatbot
   * @param {string} message - User message
   * @param {string} userType - 'customer', 'mechanic', or 'admin'
   * @param {string} userId - Unique user identifier
   * @returns {Promise<Object>} Chat response
   */
  async sendMessage(message, userType = 'customer', userId = 'user_' + Date.now()) {
    try {
      const payload = {
        message: message.trim(),
        userType: userType,
        userId: userId,
        history: this.messageHistory.slice(-5) // Last 5 messages for context
      };

      const response = await fetch(`${this.baseURL}/api/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload),
        timeout: this.timeout
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();

      // Add to history
      this.messageHistory.push({
        user: message,
        bot: data.response,
        intent: data.intent,
        timestamp: new Date()
      });

      return {
        success: true,
        response: data.response,
        intent: data.intent,
        confidence: data.confidence,
        entities: data.entities || [],
        language: data.language,
        vehicleModel: data.vehicle_model,
        timestamp: data.timestamp
      };
    } catch (error) {
      console.error('Chatbot API Error:', error.message);
      return {
        success: false,
        error: error.message,
        response: 'Sorry, unable to process your request. Please try again.'
      };
    }
  }

  /**
   * Send multiple messages in batch
   * @param {Array<string>} messages - Array of messages
   * @returns {Promise<Object>} Batch results
   */
  async sendBatch(messages) {
    try {
      const response = await fetch(`${this.baseURL}/api/chat/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ messages }),
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        count: data.count,
        results: data.results
      };
    } catch (error) {
      console.error('Batch API Error:', error.message);
      return {
        success: false,
        error: error.message,
        results: []
      };
    }
  }

  /**
   * Get available intents
   * @returns {Promise<Object>} List of intents
   */
  async getIntents() {
    try {
      const response = await fetch(`${this.baseURL}/api/intents`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        intents: data.intents,
        count: data.count
      };
    } catch (error) {
      console.error('Get Intents Error:', error.message);
      return {
        success: false,
        error: error.message,
        intents: []
      };
    }
  }

  /**
   * Check API health
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        status: data.status,
        service: data.service,
        timestamp: data.timestamp
      };
    } catch (error) {
      console.error('Health Check Error:', error.message);
      return {
        success: false,
        error: error.message,
        status: 'unhealthy'
      };
    }
  }

  /**
   * Get cache statistics
   * @returns {Promise<Object>} Cache stats
   */
  async getCacheStats() {
    try {
      const response = await fetch(`${this.baseURL}/api/cache/stats`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        stats: data.cache_stats
      };
    } catch (error) {
      console.error('Cache Stats Error:', error.message);
      return {
        success: false,
        error: error.message,
        stats: {}
      };
    }
  }

  /**
   * Find similar queries
   * @param {string} query - Query to find similar ones for
   * @returns {Promise<Object>} Similar queries
   */
  async findSimilarQueries(query) {
    try {
      const response = await fetch(`${this.baseURL}/api/similar-queries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        similarQueries: data.similar_queries
      };
    } catch (error) {
      console.error('Similar Queries Error:', error.message);
      return {
        success: false,
        error: error.message,
        similarQueries: []
      };
    }
  }

  /**
   * Get message history
   * @returns {Array} Message history
   */
  getMessageHistory() {
    return this.messageHistory;
  }

  /**
   * Clear message history
   */
  clearMessageHistory() {
    this.messageHistory = [];
  }

  /**
   * Export message history to JSON
   * @returns {string} JSON string of history
   */
  exportHistory() {
    return JSON.stringify(this.messageHistory, null, 2);
  }
}

// Export for use in React Native
export default ChatbotAPI;
