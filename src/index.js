import express from 'express';
import { MessageProcessor } from './services/messageProcessor.js';
import { config } from './config/config.js';
import { logger } from './utils/logger.js';

const app = express();
app.use(express.json());

let messageProcessor;

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'airbnb-manager-agent'
  });
});

app.get('/status', async (req, res) => {
  try {
    const status = {
      service: 'airbnb-manager-agent',
      timestamp: new Date().toISOString(),
      environment: config.server.nodeEnv,
      processedMessages: messageProcessor?.processedMessages?.size || 0
    };
    
    res.json(status);
  } catch (error) {
    logger.error('Status endpoint error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

app.post('/webhook', async (req, res) => {
  try {
    logger.info('Webhook received:', req.body);
    
    if (messageProcessor) {
      await messageProcessor.processNewMessages();
    }
    
    res.json({ success: true });
  } catch (error) {
    logger.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

async function startServer() {
  try {
    messageProcessor = new MessageProcessor();
    await messageProcessor.initialize();
    
    app.listen(config.server.port, () => {
      logger.info(`Server running on port ${config.server.port}`);
      logger.info(`Environment: ${config.server.nodeEnv}`);
    });

    await messageProcessor.startPolling();
    
    logger.info('Airbnb Manager Agent is now running and monitoring messages');
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();