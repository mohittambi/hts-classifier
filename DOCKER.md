# Docker Deployment Guide

## Quick Start

### 1. Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+

### 2. Setup

```bash
# Copy environment file
cp .env.example .env

# Edit .env with your settings (especially database credentials)
# At minimum, set:
# - DB_PASSWORD
# - GEMINI_API_KEY (optional, for Gemini features)
```

### 3. Start Services

#### Option A: Connect to Local Database (Recommended)

If you have PostgreSQL running on your host machine:

```bash
# Set DB_HOST in .env to connect to local database
# For Mac/Windows: DB_HOST=host.docker.internal
# For Linux: DB_HOST=172.17.0.1 (or your host IP)

# Start API only (connects to local PostgreSQL)
docker-compose up -d api

# Or use the dedicated local-db compose file
docker-compose -f docker-compose.local-db.yml up -d
```

#### Option B: Use Containerized Database

```bash
# Start API + PostgreSQL containers
docker-compose --profile with-db up -d

# View logs
docker-compose logs -f api

# Check status
docker-compose ps
```

### 4. Access Services

- **API Server**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health
- **PostgreSQL**: localhost:5432

### 5. Populate Database

```bash
# Run data import inside container
docker-compose exec api npm start

# Or from host (if you have Node.js)
npm start
```

## Docker Compose Files

### `docker-compose.yml` (API + Database)

Basic setup with API server and PostgreSQL:

```bash
docker-compose up -d
```

### `docker-compose.full.yml` (Full Stack)

Includes frontend with nginx:

```bash
docker-compose -f docker-compose.full.yml up -d
```

Access frontend at: http://localhost:3000

## Building Images

### API Server

```bash
docker build -t hts-api:latest .
```

### Frontend

```bash
docker build -f Dockerfile.frontend -t hts-frontend:latest .
```

## Common Commands

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f postgres
```

### Execute Commands in Container

```bash
# Run CLI commands
docker-compose exec api npm run cli list 2025

# Check database
docker-compose exec api npm run db:check

# Access shell
docker-compose exec api sh
```

### Stop and Cleanup

```bash
# Stop services (keeps volumes)
docker-compose down

# Stop and remove volumes (⚠️ deletes database data)
docker-compose down -v

# Remove images
docker-compose down --rmi all
```

## Environment Variables

Key variables (set in `.env` or `docker-compose.yml`):

### Database
- `DB_HOST`: Database host (default: `postgres` in docker-compose)
- `DB_PORT`: Database port (default: `5432`)
- `DB_NAME`: Database name (default: `hts`)
- `DB_USER`: Database user (default: `postgres`)
- `DB_PASSWORD`: Database password (⚠️ required)

### API
- `API_PORT`: API server port (default: `3001`)

### Gemini (Optional)
- `GEMINI_API_KEY`: Gemini API key
- `GEMINI_MODEL_ID`: Model to use (default: `gemini-2.5-flash`)

### HTS Data
- `HTS_YEAR`: Year for HTS data (default: `2025`)
- `HTS_REVISION`: Revision number (default: `21`)
- `HTS_AUTO_DETECT`: Auto-detect latest revision (`true`/`false`)

## Volumes

### Persistent Data

- `postgres_data`: PostgreSQL database files
- `./logs`: Gemini usage logs (mounted from host)
- `./chapters`: CSV export files (mounted from host)

### Backup Database

```bash
# Export
docker-compose exec postgres pg_dump -U postgres hts > backup.sql

# Import
docker-compose exec -T postgres psql -U postgres hts < backup.sql
```

## Troubleshooting

### Database Connection Issues

#### For Local Database Connection

```bash
# Verify PostgreSQL is running on host
# Mac/Linux:
pg_isready

# Windows:
# Check PostgreSQL service status

# Test connection from container
docker-compose exec api node -e "
  const { Pool } = require('pg');
  const pool = new Pool({
    host: process.env.DB_HOST || 'host.docker.internal',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'hts'
  });
  pool.query('SELECT 1').then(() => {
    console.log('✅ Database connection successful');
    process.exit(0);
  }).catch(err => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });
"
```

#### For Containerized Database

```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Check logs
docker-compose logs postgres

# Test connection
docker-compose exec postgres psql -U postgres -d hts -c "SELECT 1;"
```

#### Common Issues

**"Connection refused" when using host.docker.internal:**
- **Mac/Windows**: `host.docker.internal` should work automatically
- **Linux**: Use `172.17.0.1` or your host's IP address instead
  ```bash
  # Find your host IP
  ip addr show docker0 | grep inet
  
  # Or use:
  DB_HOST=172.17.0.1 docker-compose up -d
  ```

**PostgreSQL not accepting connections:**
- Check `postgresql.conf`: `listen_addresses = '*'` or `listen_addresses = 'localhost'`
- Check `pg_hba.conf`: Ensure it allows connections from Docker network
- For local database, you may need to add:
  ```
  host    all    all    172.17.0.0/16    md5
  ```

### API Not Starting

```bash
# Check API logs
docker-compose logs api

# Verify environment variables
docker-compose exec api env | grep DB_

# Rebuild image
docker-compose build api
docker-compose up -d api
```

### Port Conflicts

If ports 3001 or 5432 are already in use:

```bash
# Edit docker-compose.yml and change:
ports:
  - "3002:3001"  # Use different host port
```

### Permission Issues

```bash
# Fix log directory permissions
sudo chown -R $USER:$USER logs chapters

# Or run with user mapping
# Add to docker-compose.yml:
user: "${UID:-1000}:${GID:-1000}"
```

## Production Deployment

### Security Recommendations

1. **Use Docker Secrets** for sensitive data:
   ```yaml
   secrets:
     db_password:
       file: ./secrets/db_password.txt
   ```

2. **Use Read-Only Volumes** where possible:
   ```yaml
   volumes:
     - ./logs:/app/logs:rw
     - ./chapters:/app/chapters:rw
   ```

3. **Limit Resource Usage**:
   ```yaml
   deploy:
     resources:
       limits:
         cpus: '1'
         memory: 1G
   ```

4. **Use Health Checks** (already included)

5. **Enable Log Rotation**:
   ```yaml
   logging:
     driver: "json-file"
     options:
       max-size: "10m"
       max-file: "3"
   ```

## Multi-Environment Setup

### Development

```bash
docker-compose -f docker-compose.yml up
```

### Production

```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

Create `docker-compose.prod.yml` with production overrides:
- Resource limits
- Logging configuration
- Security settings
- Network configuration

