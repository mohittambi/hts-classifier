#!/bin/bash
# Setup script to configure .env for Docker to connect to local PostgreSQL

set -e

ENV_FILE=".env"
BACKUP_FILE=".env.backup.$(date +%Y%m%d_%H%M%S)"

echo "🔧 Setting up .env for Docker to connect to local PostgreSQL..."

# Backup existing .env if it exists
if [ -f "$ENV_FILE" ]; then
    echo "📦 Backing up existing .env to $BACKUP_FILE"
    cp "$ENV_FILE" "$BACKUP_FILE"
fi

# Detect OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux - use Docker bridge gateway IP
    DEFAULT_DB_HOST="172.17.0.1"
    echo "🐧 Detected Linux - using Docker bridge gateway IP"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    DEFAULT_DB_HOST="host.docker.internal"
    echo "🍎 Detected macOS - using host.docker.internal"
else
    # Windows or other - try host.docker.internal
    DEFAULT_DB_HOST="host.docker.internal"
    echo "🪟 Using host.docker.internal (should work on Windows/Mac)"
fi

# Read existing .env or create new one
if [ -f "$ENV_FILE" ]; then
    # Update existing .env
    echo "📝 Updating existing .env file..."
    
    # Remove old DB_HOST if it exists
    grep -v "^DB_HOST=" "$ENV_FILE" > "${ENV_FILE}.tmp" || true
    
    # Add correct DB_HOST
    echo "DB_HOST=${DEFAULT_DB_HOST}" >> "${ENV_FILE}.tmp"
    
    # Preserve other DB_* variables if they exist, otherwise add defaults
    if ! grep -q "^DB_PORT=" "${ENV_FILE}.tmp"; then
        echo "DB_PORT=5432" >> "${ENV_FILE}.tmp"
    fi
    if ! grep -q "^DB_NAME=" "${ENV_FILE}.tmp"; then
        echo "DB_NAME=hts" >> "${ENV_FILE}.tmp"
    fi
    if ! grep -q "^DB_USER=" "${ENV_FILE}.tmp"; then
        echo "DB_USER=postgres" >> "${ENV_FILE}.tmp"
    fi
    if ! grep -q "^DB_PASSWORD=" "${ENV_FILE}.tmp"; then
        echo "# DB_PASSWORD=your_password_here" >> "${ENV_FILE}.tmp"
        echo "⚠️  Please set DB_PASSWORD in .env file"
    fi
    
    mv "${ENV_FILE}.tmp" "$ENV_FILE"
else
    # Create new .env
    echo "✨ Creating new .env file..."
    cat > "$ENV_FILE" << EOF
# Database Configuration for Docker
# Docker will connect to PostgreSQL running on your host machine
DB_HOST=${DEFAULT_DB_HOST}
DB_PORT=5432
DB_NAME=hts
DB_USER=postgres
# IMPORTANT: Set your PostgreSQL password below
DB_PASSWORD=your_password_here

# Database SSL (set to true if your PostgreSQL requires SSL)
DB_SSL=false

# API Configuration
API_PORT=3001

# Gemini Configuration (optional)
# GEMINI_API_KEY=your_gemini_api_key_here

# HTS Data Configuration
HTS_YEAR=2025
HTS_REVISION=21
EOF
    echo "⚠️  Please edit .env and set your DB_PASSWORD"
fi

echo ""
echo "✅ .env file configured!"
echo ""
echo "📋 Current DB configuration:"
grep "^DB_" "$ENV_FILE" | grep -v "PASSWORD" || true
echo ""
echo "🔍 Next steps:"
echo "1. Edit .env and set your DB_PASSWORD"
echo "2. Verify PostgreSQL is running: pg_isready -h localhost -p 5432"
echo "3. Restart Docker container: docker-compose down api && docker-compose up -d api"
echo "4. Check logs: docker-compose logs -f api"
echo ""

