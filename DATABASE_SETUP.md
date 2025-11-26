# Database Setup Guide

## Quick Fix for "Database not configured" Error

The error occurs because the database environment variables are not set. Follow these steps:

### Step 1: Create `.env` file

Copy the example file:
```bash
cp .env.example .env
```

### Step 2: Configure Database Settings

Edit `.env` and set your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hts
DB_USER=postgres
DB_PASSWORD=your_actual_password
DB_SSL=false
```

### Step 3: Create the Database (if it doesn't exist)

```bash
# Connect to PostgreSQL
psql -U postgres

# Create the database
CREATE DATABASE hts;

# Exit
\q
```

### Step 4: Populate the Database

Run the data import to populate the database:

```bash
npm start
```

This will:
1. Download HTS data from USITC
2. Export to CSV files
3. **Save to PostgreSQL database** (if configured)

### Step 5: Restart the API Server

```bash
npm run api:dev
```

The API should now connect successfully!

## Verification

Check if the database connection works:

```bash
# Test the API health endpoint
curl http://localhost:3001/api/health
```

You should see:
```json
{
  "status": "ok",
  "database": "connected"
}
```

## Common Issues

### Issue: "Database not configured"

**Solution**: Make sure `.env` file exists and has all required variables:
- `DB_HOST`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

### Issue: "Connection refused"

**Solution**: 
1. Check PostgreSQL is running: `pg_isready`
2. Verify host and port are correct
3. Check firewall settings

### Issue: "Authentication failed"

**Solution**:
1. Verify username and password are correct
2. Check PostgreSQL user permissions
3. Try connecting manually: `psql -U postgres -d hts`

### Issue: "Database does not exist"

**Solution**:
```bash
createdb -U postgres hts
```

## Alternative: Run Without Database

If you don't want to use a database, the API will still work but will return "Database not configured" errors. The CSV export functionality will still work.

To disable database features, simply don't set the database environment variables in `.env`.

