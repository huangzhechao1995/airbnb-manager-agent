import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';

class AIService {
  constructor() {
    this.anthropic = new Anthropic({
      apiKey: config.ai.anthropicApiKey
    });
  }

  async analyzeMessage(message, conversationHistory = [], propertyDetails = {}) {
    try {
      const systemPrompt = `You are an Airbnb property manager assistant. Your role is to help guests with their inquiries professionally and helpfully.

Property Details:
${JSON.stringify(propertyDetails, null, 2)}

Guidelines:
1. For general questions (check-in, amenities, local recommendations), provide helpful responses
2. For maintenance requests or repairs, acknowledge and mention that the owner will be contacted
3. For unclear or complex issues, indicate that you'll escalate to the owner
4. Be friendly, professional, and concise
5. Use the conversation history for context

Respond with a JSON object containing:
- "response": your message to the guest
- "needsOwnerAttention": boolean indicating if owner should be emailed
- "category": "general", "maintenance", "unclear", or "emergency"
- "summary": brief summary of the guest's request`;

      const conversationContext = conversationHistory
        .slice(-10)
        .map(msg => `${msg.type}: ${msg.message}`)
        .join('\n');

      const userPrompt = `Recent conversation:
${conversationContext}

Latest guest message: ${message}

Please analyze this message and provide an appropriate response.`;

      const response = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1000,
        temperature: 0.7,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: userPrompt
          }
        ]
      });

      const analysis = JSON.parse(response.content[0].text);
      logger.info(`AI analyzed message with category: ${analysis.category}`);
      
      return analysis;
    } catch (error) {
      logger.error('AI analysis failed:', error);
      
      return {
        response: "Thank you for your message. I'm processing your request and will get back to you shortly. If this is urgent, please don't hesitate to call.",
        needsOwnerAttention: true,
        category: 'unclear',
        summary: 'AI processing failed - manual review needed'
      };
    }
  }

  async generatePropertySummary(listings) {
    try {
      const prompt = `Based on these Airbnb listings, create a comprehensive property details summary that can be used by an AI assistant to help guests:

${JSON.stringify(listings, null, 2)}

Please provide a structured summary including:
- Property amenities
- Check-in/check-out procedures
- House rules
- Local recommendations
- Emergency contacts
- Common guest questions and answers`;

      const response = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        temperature: 0.3,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      return response.content[0].text;
    } catch (error) {
      logger.error('Failed to generate property summary:', error);
      return 'Property details are being updated. Please contact the owner for specific questions.';
    }
  }
}

export { AIService };