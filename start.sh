#!/bin/bash

# Base Image Patching Automation Dashboard - Start Script
# This script starts the development server with all dependencies

echo "🚀 Starting Base Image Patching Automation Dashboard..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ to continue."
    exit 1
fi

# Check if npm is installed  
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm to continue."
    exit 1
fi

# Display Node.js version
echo "📦 Node.js version: $(node --version)"
echo "📦 npm version: $(npm --version)"
echo ""

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📥 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies."
        exit 1
    fi
    echo "✅ Dependencies installed successfully!"
    echo ""
fi

# Check for environment configuration
echo "🔧 Environment Configuration:"

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found"
    if [ -f ".env-sample" ]; then
        echo "📋 Found .env-sample file. Copy it to .env and configure your settings:"
        echo "   cp .env-sample .env"
        echo "   # Then edit .env with your GitLab credentials"
    fi
    echo ""
else
    echo "✅ .env file found"
    
    # Load environment variables
    if [ -f ".env" ]; then
        export $(cat .env | grep -v '^#' | xargs)
    fi
    
    # Check critical variables
    if [ -z "$GITLAB_TOKEN" ]; then
        echo "⚠️  GITLAB_TOKEN not set - GitLab integration will not work"
    else
        echo "✅ GITLAB_TOKEN configured"
    fi

    if [ -z "$GITLAB_PROJECT_ID" ]; then
        echo "⚠️  GITLAB_PROJECT_ID not set - using default project ID"
    else
        echo "✅ GITLAB_PROJECT_ID configured"
    fi
fi
echo ""

# Create data directories if they don't exist
mkdir -p data/requests data/artifacts
echo "📁 Data directories ready"
echo ""

# Start the development server
echo "🌟 Starting development server..."
echo "📍 Application will be available at: http://localhost:5000"
echo "🔄 Hot reload enabled - changes will be reflected automatically"
echo "⛔ Press Ctrl+C to stop the server"
echo ""

# Run the development server
npm run dev