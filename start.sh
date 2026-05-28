#!/bin/bash

# Trello Automation System - Quick Start Script
# Run this script to automatically set up and start the automation system

set -e

echo "🚀 Trello Automation - Quick Start"
echo "=================================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "Download from: https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js $(node --version) installed"
echo "✓ npm $(npm --version) installed"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your Trello API credentials:"
    echo "   - TRELLO_API_KEY"
    echo "   - TRELLO_API_TOKEN"
    echo "   - Board ID"
    echo ""
    echo "Get credentials from: https://trello.com/app-key"
    echo ""
    echo "Then run this script again!"
    exit 0
fi

# Install dependencies
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Test API connection
echo "🧪 Testing Trello API connection..."
npm test

echo ""
echo "✅ Setup complete!"
echo ""
echo "🌐 Starting server at http://localhost:3000"
npm start
