#!/bin/bash

# Airbnb Manager Agent Deployment Script

set -e

echo "🚀 Deploying Airbnb Manager Agent..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found! Please create it from .env.example"
    exit 1
fi

# Create logs directory
mkdir -p logs

# Build and start the containers
echo "🔨 Building Docker containers..."
docker-compose build

echo "🏁 Starting services..."
docker-compose up -d

echo "⏳ Waiting for service to be healthy..."
sleep 10

# Health check
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ Service is healthy and running!"
    echo "📊 Status available at: http://localhost:3000/status"
    echo "📝 Logs: docker-compose logs -f"
else
    echo "❌ Service failed to start properly"
    echo "Check logs with: docker-compose logs"
    exit 1
fi

echo "🎉 Deployment complete!"