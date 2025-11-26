#!/bin/bash
# Quick fix script to update .env for Docker to connect to local PostgreSQL

ENV_FILE=".env"

echo "🔧 Fixing Docker database connection..."

# Detect OS for default DB_HOST
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    DB_HOST_VALUE="172.17.0.1"
    echo "🐧 Linux detected - using 172.17.0.1"
else
    DB_HOST_VALUE="host.docker.internal"
    echo "🍎 Mac/Windows detected - using host.docker.internal"
fi

if [ -f "$ENV_FILE" ]; then
    # Backup
    cp "$ENV_FILE" "${ENV_FILE}.backup.$(date +%Y%m%d_%H%M%S)"
    echo "📦 Backed up existing .env"
    
    # Update DB_HOST
    if grep -q "^DB_HOST=" "$ENV_FILE"; then
        # Replace existing DB_HOST
        sed -i.bak "s/^DB_HOST=.*/DB_HOST=${DB_HOST_VALUE}/" "$ENV_FILE"
        rm -f "${ENV_FILE}.bak"
        echo "✅ Updated DB_HOST to ${DB_HOST_VALUE}"
    else
        # Add DB_HOST if it doesn't exist
        echo "DB_HOST=${DB_HOST_VALUE}" >> "$ENV_FILE"
        echo "✅ Added DB_HOST=${DB_HOST_VALUE}"
    fi
    
    echo ""
    echo "📋 Current DB settings in .env:"
    grep "^DB_" "$ENV_FILE" | sed 's/PASSWORD=.*/PASSWORD=***/' || echo "No DB_* settings found"
else
    echo "❌ .env file not found!"
    echo "Creating .env file with correct settings..."
    cat > "$ENV_FILE" << EOF
DB_HOST=${DB_HOST_VALUE}
DB_PORT=5432
DB_NAME=hts
DB_USER=postgres
DB_PASSWORD=your_password_here
EOF
    echo "✅ Created .env file"
    echo "⚠️  Please edit .env and set your DB_PASSWORD"
fi

echo ""
echo "🔄 Next: Restart Docker container"
echo "   docker-compose down api && docker-compose up -d api"

