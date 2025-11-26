# Quick Fix: Docker Connecting to Local PostgreSQL

## The Problem
Docker container is trying to connect to `127.0.0.1:5432` (localhost inside container) instead of your host machine's PostgreSQL.

## The Solution

### Step 1: Update your `.env` file

Make sure your `.env` file has the correct `DB_HOST`:

**For Mac/Windows:**
```env
DB_HOST=host.docker.internal
DB_PORT=5432
DB_NAME=hts
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
```

**For Linux:**
```env
DB_HOST=172.17.0.1
DB_PORT=5432
DB_NAME=hts
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
```

### Step 2: Verify your `.env` file

```bash
# Check if DB_HOST is set correctly
cat .env | grep DB_HOST

# Should show:
# DB_HOST=host.docker.internal  (Mac/Windows)
# OR
# DB_HOST=172.17.0.1  (Linux)
```

### Step 3: Restart Docker container

```bash
# Stop the container
docker-compose down api

# Start it again (it will read from .env)
docker-compose up -d api

# Check logs to verify connection
docker-compose logs -f api
```

### Step 4: Verify PostgreSQL is accessible

```bash
# Test from your host machine
pg_isready -h localhost -p 5432

# Should show: localhost:5432 - accepting connections
```

## Common Issues

### Issue: `.env` file has `DB_HOST=localhost`
**Fix:** Change to `DB_HOST=host.docker.internal` (Mac/Windows) or `DB_HOST=172.17.0.1` (Linux)

### Issue: `.env` file doesn't exist
**Fix:** Create it with the values above

### Issue: PostgreSQL not accepting connections
**Fix:** Check your PostgreSQL configuration:
- `postgresql.conf`: `listen_addresses = '*'` or `listen_addresses = 'localhost'`
- `pg_hba.conf`: Add rule for Docker network: `host all all 172.17.0.0/16 md5`

## Quick Command Reference

```bash
# Create/update .env file (Mac/Windows)
cat > .env << EOF
DB_HOST=host.docker.internal
DB_PORT=5432
DB_NAME=hts
DB_USER=postgres
DB_PASSWORD=your_password_here
EOF

# Restart container
docker-compose down api && docker-compose up -d api

# Check connection
docker-compose logs api | grep -i "connect\|error"
```

