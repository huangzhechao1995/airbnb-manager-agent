import { HostawayService } from './hostaway.js';
import { AIService } from './ai.js';
import { EmailService } from './email.js';
import { logger } from '../utils/logger.js';

class MessageProcessor {
  constructor() {
    this.hostaway = new HostawayService();
    this.ai = new AIService();
    this.email = new EmailService();
    this.processedMessages = new Set();
    this.propertyDetails = {};
  }

  async initialize() {
    try {
      await this.hostaway.authenticate();
      await this.loadPropertyDetails();
      await this.email.testConnection();
      
      logger.info('Message processor initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize message processor:', error);
      throw error;
    }
  }

  async loadPropertyDetails() {
    try {
      const listings = await this.hostaway.getListings();
      this.propertyDetails = await this.ai.generatePropertySummary(listings);
      logger.info('Property details loaded and processed');
    } catch (error) {
      logger.error('Failed to load property details:', error);
      this.propertyDetails = 'Property details are being updated.';
    }
  }

  async processNewMessages() {
    try {
      const messages = await this.hostaway.getMessages();
      const newMessages = messages.filter(msg => 
        !this.processedMessages.has(msg.id) && 
        msg.type === 'guest'
      );

      logger.info(`Processing ${newMessages.length} new messages`);

      for (const message of newMessages) {
        await this.processMessage(message);
        this.processedMessages.add(message.id);
      }

      if (this.processedMessages.size > 10000) {
        const toKeep = Array.from(this.processedMessages).slice(-5000);
        this.processedMessages.clear();
        toKeep.forEach(id => this.processedMessages.add(id));
      }

    } catch (error) {
      logger.error('Failed to process new messages:', error);
    }
  }

  async processMessage(message) {
    try {
      logger.info(`Processing message ${message.id} from conversation ${message.conversationId}`);

      const conversationHistory = await this.hostaway.getConversationHistory(
        message.conversationId,
        10
      );

      const guestInfo = await this.extractGuestInfo(message);

      const analysis = await this.ai.analyzeMessage(
        message.message,
        conversationHistory,
        this.propertyDetails
      );

      if (analysis.needsOwnerAttention) {
        await this.notifyOwner(message, analysis, guestInfo);
      }

      if (analysis.response && analysis.category !== 'emergency') {
        await this.hostaway.sendMessage(message.conversationId, analysis.response);
      }

      logger.info(`Message ${message.id} processed - Category: ${analysis.category}`);

    } catch (error) {
      logger.error(`Failed to process message ${message.id}:`, error);
      
      try {
        await this.email.sendOwnerNotification(
          'Message Processing Error',
          `Failed to process message: ${message.message}\n\nError: ${error.message}`,
          { reservationId: message.reservationId }
        );
      } catch (emailError) {
        logger.error('Failed to send error notification:', emailError);
      }
    }
  }

  async extractGuestInfo(message) {
    try {
      const reservations = await this.hostaway.getReservations();
      const reservation = reservations.find(r => r.id === message.reservationId);
      
      if (reservation) {
        return {
          name: reservation.guestName,
          reservationId: reservation.id,
          propertyName: reservation.listingMapName,
          checkIn: reservation.arrivalDate,
          checkOut: reservation.departureDate,
          guestPhone: reservation.phone,
          guestEmail: reservation.guestEmail
        };
      }
      
      return {
        reservationId: message.reservationId
      };
    } catch (error) {
      logger.error('Failed to extract guest info:', error);
      return { reservationId: message.reservationId };
    }
  }

  async notifyOwner(message, analysis, guestInfo) {
    try {
      switch (analysis.category) {
        case 'maintenance':
          await this.email.sendMaintenanceRequest(message.message, guestInfo);
          break;
        case 'emergency':
          await this.email.sendEmergencyAlert(message.message, guestInfo);
          break;
        case 'unclear':
        default:
          await this.email.sendUnclearRequest(message.message, analysis.summary, guestInfo);
          break;
      }
    } catch (error) {
      logger.error('Failed to notify owner:', error);
    }
  }

  async startPolling() {
    const pollInterval = 30000; // 30 seconds
    
    logger.info(`Starting message polling every ${pollInterval}ms`);
    
    setInterval(async () => {
      try {
        await this.processNewMessages();
      } catch (error) {
        logger.error('Error during polling:', error);
      }
    }, pollInterval);

    await this.processNewMessages();
  }
}

export { MessageProcessor };