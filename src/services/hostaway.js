import axios from 'axios';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';

class HostawayService {
  constructor() {
    this.baseUrl = config.hostaway.baseUrl;
    this.accessToken = null;
    this.tokenExpiry = null;
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000
    });
  }

  async authenticate() {
    try {
      const response = await axios.post(`${this.baseUrl}/accessTokens`, {
        grant_type: 'password',
        username: config.hostaway.username,
        password: config.hostaway.password,
        client_id: config.hostaway.apiKey,
        scope: 'general'
      });

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
      
      this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
      
      logger.info('Successfully authenticated with Hostaway');
      return true;
    } catch (error) {
      logger.error('Hostaway authentication failed:', error.response?.data || error.message);
      throw error;
    }
  }

  async ensureAuthenticated() {
    if (!this.accessToken || Date.now() >= this.tokenExpiry - 60000) {
      await this.authenticate();
    }
  }

  async getMessages(lastCheckTime = null) {
    await this.ensureAuthenticated();
    
    try {
      const params = {
        limit: 100,
        offset: 0
      };
      
      if (lastCheckTime) {
        params.created_after = lastCheckTime;
      }

      const response = await this.axiosInstance.get('/messages', { params });
      
      logger.debug(`Retrieved ${response.data.result.length} messages from Hostaway`);
      return response.data.result;
    } catch (error) {
      logger.error('Failed to get messages:', error.response?.data || error.message);
      throw error;
    }
  }

  async sendMessage(conversationId, message) {
    await this.ensureAuthenticated();
    
    try {
      const response = await this.axiosInstance.post('/messages', {
        conversationId: conversationId,
        message: message,
        type: 'host'
      });
      
      logger.info(`Message sent to conversation ${conversationId}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to send message to conversation ${conversationId}:`, error.response?.data || error.message);
      throw error;
    }
  }

  async getReservations() {
    await this.ensureAuthenticated();
    
    try {
      const response = await this.axiosInstance.get('/reservations', {
        params: {
          limit: 100,
          includeResolved: 0
        }
      });
      
      return response.data.result;
    } catch (error) {
      logger.error('Failed to get reservations:', error.response?.data || error.message);
      throw error;
    }
  }

  async getListings() {
    await this.ensureAuthenticated();
    
    try {
      const response = await this.axiosInstance.get('/listings');
      return response.data.result;
    } catch (error) {
      logger.error('Failed to get listings:', error.response?.data || error.message);
      throw error;
    }
  }

  async getConversationHistory(conversationId, limit = 50) {
    await this.ensureAuthenticated();
    
    try {
      const response = await this.axiosInstance.get(`/conversations/${conversationId}/messages`, {
        params: { limit }
      });
      
      return response.data.result;
    } catch (error) {
      logger.error(`Failed to get conversation history for ${conversationId}:`, error.response?.data || error.message);
      throw error;
    }
  }
}

export { HostawayService };