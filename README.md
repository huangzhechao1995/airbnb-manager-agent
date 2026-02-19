# Airbnb Manager Agent

A 24/7 automated guest communication system that integrates with Hostaway to manage Airbnb guest messages using AI.

## Features

- **Automated Guest Responses**: AI-powered responses to common guest inquiries
- **Smart Escalation**: Automatically emails owner for maintenance requests and unclear situations  
- **24/7 Monitoring**: Continuous message monitoring and processing
- **Hostaway Integration**: Direct integration with Hostaway API
- **Email Notifications**: Owner alerts for important guest requests
- **Property Context**: Uses property details to provide accurate responses

## Setup

1. **Clone and install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Required Environment Variables**:
   - `HOSTAWAY_USERNAME`: Your Hostaway username
   - `HOSTAWAY_PASSWORD`: Your Hostaway password  
   - `HOSTAWAY_API_KEY`: Your Hostaway API key
   - `ANTHROPIC_API_KEY`: Your Anthropic API key
   - `SMTP_USER`: Gmail address for sending notifications
   - `SMTP_PASS`: Gmail app password

## Deployment

### Docker (Recommended)
```bash
./deploy.sh
```

### Manual
```bash
npm start
```

## API Endpoints

- `GET /health` - Health check
- `GET /status` - Service status and metrics
- `POST /webhook` - Manual message processing trigger

## How It Works

1. **Message Monitoring**: Polls Hostaway API every 30 seconds for new guest messages
2. **AI Analysis**: Each message is analyzed by Claude AI to determine:
   - Appropriate response
   - Category (general, maintenance, emergency, unclear)
   - Whether owner attention is needed
3. **Response**: Sends AI-generated response to guest
4. **Owner Notification**: Emails owner for maintenance requests or unclear situations

## Message Categories

- **General**: Common questions (check-in, amenities) - handled automatically
- **Maintenance**: Repair requests - owner emailed, guest notified
- **Emergency**: Urgent situations - immediate owner alert
- **Unclear**: Complex issues - escalated to owner

## Monitoring

- Logs stored in `logs/` directory
- Health checks at `/health` endpoint
- Status information at `/status` endpoint
- Docker health checks included

## Security

- Credentials stored in environment variables (never in code)
- `.env` file excluded from Git
- Production-ready Docker configuration

## Owner Notifications

You'll receive emails for:
- Maintenance requests
- Emergency situations  
- Messages the AI cannot handle
- System errors

All emails include guest details and conversation context.