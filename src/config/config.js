import dotenv from 'dotenv';

dotenv.config();

export const config = {
  hostaway: {
    username: process.env.HOSTAWAY_USERNAME,
    password: process.env.HOSTAWAY_PASSWORD,
    apiKey: process.env.HOSTAWAY_API_KEY,
    baseUrl: 'https://api.hostaway.com/v1'
  },
  email: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  },
  owner: {
    email: process.env.OWNER_EMAIL || 'huangzhechao1995@gmail.com'
  },
  ai: {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY
  },
  server: {
    port: parseInt(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || 'development'
  },
  polling: {
    messageInterval: parseInt(process.env.MESSAGE_POLL_INTERVAL) || 30000
  }
};