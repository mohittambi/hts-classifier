# Fix Connection Issues

## Problem: ECONNREFUSED Errors

The frontend is getting `ECONNREFUSED` errors when trying to connect to the API server.

## Solution Steps

### 1. Restart the API Server

The API server needs to be restarted to pick up the database configuration fix.

**Stop the current API server** (if running):
- Press `Ctrl+C` in the terminal running the API server

**Start it again**:
```bash
npm run api:dev
```

You should see:
```
✅ Database connected for API
🚀 API server running on http://localhost:3001
```

### 2. Verify API is Working

Test the health endpoint:
```bash
curl http://localhost:3001/api/health
```

Should return:
```json
{"status":"ok","database":"connected"}
```

### 3. Check Database Connection

If you still see "database not configured", verify your `.env` file:

```bash
# Check .env has all required variables
cat .env | grep DB_
```

Required variables:
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_NAME=hts`
- `DB_USER=mohittambi` (or your PostgreSQL username)
- `DB_PASSWORD=` (can be empty for local peer auth)

### 4. Ensure Database Exists and Has Data

```bash
# Check if database exists
psql -U mohittambi -l | grep hts

# If database doesn't exist, create it
createdb -U mohittambi hts

# Populate with data
npm start
```

### 5. Restart Frontend (if needed)

If the frontend is still showing errors, restart it:

```bash
# Stop frontend (Ctrl+C)
# Then restart
npm run frontend
```

## Quick Test

After restarting the API server, test these endpoints:

```bash
# Health check
curl http://localhost:3001/api/health

# Stats (should work if database is connected)
curl http://localhost:3001/api/stats

# Search (should return data)
curl "http://localhost:3001/api/hts/search?limit=10"
```

## If Still Not Working

1. **Check PostgreSQL is running**:
   ```bash
   pg_isready
   ```

2. **Test database connection manually**:
   ```bash
   psql -U mohittambi -d hts -c "SELECT COUNT(*) FROM hts_records;"
   ```

3. **Check API server logs** for error messages

4. **Verify port 3001 is not blocked**:
   ```bash
   lsof -i:3001
   ```

