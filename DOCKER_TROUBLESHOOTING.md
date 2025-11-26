# Docker Troubleshooting Guide

## Database Connection Issues

### Error: `ECONNREFUSED 127.0.0.1:5432` or `ECONNREFUSED ::1:5432`

**Problem**: The Docker container is trying to connect to `localhost` (127.0.0.1) instead of your host machine's PostgreSQL.

**Solution**: 

1. **Check your `.env` file** - Make sure `DB_HOST` is set correctly:
   ```bash
   # For Mac/Windows (recommended)
   DB_HOST=host.docker.internal
   
   # For Linux
   DB_HOST=172.17.0.1
   # OR your host machine's IP address
   ```

2. **Verify `.env` file exists and has correct values**:
   ```bash
   cat .env | grep DB_HOST
   ```

3. **If `.env` doesn't exist or has wrong value**, create/update it:
   ```bash
   # Create .env file
   echo "DB_HOST=host.docker.internal" >> .env
   echo "DB_PORT=5432" >> .env
   echo "DB_NAME=hts" >> .env
   echo "DB_USER=your_username" >> .env
   echo "DB_PASSWORD=your_password" >> .env
   ```

4. **Restart the container**:
   ```bash
   docker-compose down api
   docker-compose up -d api
   ```

5. **Verify PostgreSQL is running on your host**:
   ```bash
   # Mac/Linux
   pg_isready -h localhost -p 5432
   
   # Or check if PostgreSQL service is running
   # Mac (Homebrew)
   brew services list | grep postgresql
   
   # Linux
   systemctl status postgresql
   ```

6. **Test connection from container**:
   ```bash
   docker exec hts-api printenv | grep DB_HOST
   # Should show: DB_HOST=host.docker.internal
   ```

### Error: `host.docker.internal` not resolving (Linux)

**Problem**: On Linux, `host.docker.internal` may not work by default.

**Solution**:

1. **Use the Docker bridge gateway IP**:
   ```bash
   # Find the gateway IP
   ip addr show docker0 | grep inet
   
   # Usually it's 172.17.0.1
   DB_HOST=172.17.0.1
   ```

2. **Or use your host machine's IP address**:
   ```bash
   # Find your host IP
   hostname -I | awk '{print $1}'
   
   # Use that IP in .env
   DB_HOST=<your_host_ip>
   ```

3. **Or add to docker-compose.yml** (already included):
   ```yaml
   extra_hosts:
     - "host.docker.internal:host-gateway"
   ```

### PostgreSQL Not Accepting Connections

**Problem**: PostgreSQL is running but rejecting connections from Docker.

**Solution**:

1. **Check PostgreSQL configuration** (`postgresql.conf`):
   ```conf
   listen_addresses = '*'  # or 'localhost'
   ```

2. **Check `pg_hba.conf`** - Add rule to allow Docker network:
   ```
   # Allow connections from Docker network
   host    all    all    172.17.0.0/16    md5
   # Or for specific IP
   host    all    all    172.17.0.1/32    md5
   ```

3. **Restart PostgreSQL** after making changes:
   ```bash
   # Mac (Homebrew)
   brew services restart postgresql
   
   # Linux
   sudo systemctl restart postgresql
   ```

### Verify Connection

Test the connection from inside the container:

```bash
# Enter the container
docker exec -it hts-api sh

# Test connection (if psql is available)
psql -h host.docker.internal -U postgres -d hts -c "SELECT 1;"

# Or check environment
printenv | grep DB_
```

### Quick Fix Commands

```bash
# Stop container
docker-compose down api

# Set DB_HOST explicitly and restart
DB_HOST=host.docker.internal docker-compose up -d api

# Check logs
docker-compose logs -f api
```

