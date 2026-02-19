import nodemailer from 'nodemailer';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: config.email.auth
    });
  }

  async sendOwnerNotification(subject, content, guestInfo = {}) {
    try {
      const emailContent = `
        <h3>${subject}</h3>
        
        <h4>Guest Information:</h4>
        <ul>
          <li><strong>Name:</strong> ${guestInfo.name || 'N/A'}</li>
          <li><strong>Reservation ID:</strong> ${guestInfo.reservationId || 'N/A'}</li>
          <li><strong>Property:</strong> ${guestInfo.propertyName || 'N/A'}</li>
          <li><strong>Check-in:</strong> ${guestInfo.checkIn || 'N/A'}</li>
          <li><strong>Check-out:</strong> ${guestInfo.checkOut || 'N/A'}</li>
        </ul>
        
        <h4>Message Details:</h4>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0;">
          ${content}
        </div>
        
        <p><em>This email was sent by your Airbnb Manager Agent</em></p>
      `;

      const mailOptions = {
        from: config.email.auth.user,
        to: config.owner.email,
        subject: `[Airbnb Manager] ${subject}`,
        html: emailContent
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Owner notification email sent: ${result.messageId}`);
      
      return result;
    } catch (error) {
      logger.error('Failed to send owner notification:', error);
      throw error;
    }
  }

  async sendMaintenanceRequest(guestMessage, guestInfo = {}) {
    const subject = 'Maintenance Request from Guest';
    const content = `
      <p><strong>The guest has submitted a maintenance request:</strong></p>
      <blockquote style="border-left: 4px solid #007bff; padding-left: 15px; margin-left: 0;">
        ${guestMessage}
      </blockquote>
      <p>Please review this request and take appropriate action.</p>
    `;
    
    return this.sendOwnerNotification(subject, content, guestInfo);
  }

  async sendUnclearRequest(guestMessage, aiSummary, guestInfo = {}) {
    const subject = 'Guest Inquiry Needs Your Attention';
    const content = `
      <p><strong>AI Summary:</strong> ${aiSummary}</p>
      
      <p><strong>Guest Message:</strong></p>
      <blockquote style="border-left: 4px solid #ffc107; padding-left: 15px; margin-left: 0;">
        ${guestMessage}
      </blockquote>
      
      <p>This message requires your personal attention as the AI was unable to provide a suitable automated response.</p>
    `;
    
    return this.sendOwnerNotification(subject, content, guestInfo);
  }

  async sendEmergencyAlert(guestMessage, guestInfo = {}) {
    const subject = '🚨 EMERGENCY: Immediate Attention Required';
    const content = `
      <div style="background-color: #dc3545; color: white; padding: 15px; border-radius: 5px; margin: 10px 0;">
        <h3 style="color: white; margin: 0;">EMERGENCY SITUATION</h3>
      </div>
      
      <p><strong>Guest Message:</strong></p>
      <blockquote style="border-left: 4px solid #dc3545; padding-left: 15px; margin-left: 0;">
        ${guestMessage}
      </blockquote>
      
      <p><strong>PLEASE RESPOND IMMEDIATELY</strong></p>
    `;
    
    return this.sendOwnerNotification(subject, content, guestInfo);
  }

  async testConnection() {
    try {
      await this.transporter.verify();
      logger.info('Email service connection verified');
      return true;
    } catch (error) {
      logger.error('Email service connection failed:', error);
      return false;
    }
  }
}

export { EmailService };