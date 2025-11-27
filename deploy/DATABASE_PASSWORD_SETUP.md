# Database Password Setup Guide

## .env Configuration on EC2

Your `.env` file should have:

```env
DB_HOST=localhost          # or your RDS endpoint
DB_PORT=5432               # ✅ Correct (standard PostgreSQL port)
DB_NAME=hts                # ✅ Correct
DB_USER=hts_user           # ✅ Correct
DB_PASSWORD=your_secure_password_here  # ⚠️ Set this!
DB_SSL=false               # ✅ Correct (true for RDS)
```

## Where to Change Database Password

### Option A: PostgreSQL on EC2 (Local Database)

#### Step 1: Set Password in PostgreSQL

```bash
# SSH to EC2
ssh ec2-user@your-ec2-ip

# Connect to PostgreSQL as postgres user
sudo -u postgres psql

# In PostgreSQL prompt, set password for hts_user
ALTER USER hts_user WITH PASSWORD 'your_secure_password_here';

# Verify user exists
\du

# Exit
\q
```

#### Step 2: Update .env File

```bash
cd ~/workspace
nano .env

# Update this line:
DB_PASSWORD=your_secure_password_here
```

#### Step 3: Restart Application

```bash
# If containers are running
docker-compose -f docker-compose.ecr.yml restart api
```

### Option B: AWS RDS

#### Step 1: Change Password in RDS

**Via AWS Console:**
1. Go to RDS Console → Databases
2. Select your database instance
3. Click "Modify"
4. Under "Database authentication", change master password
5. Click "Continue" → "Modify DB instance"
6. Wait for modification to complete

**Via AWS CLI:**
```bash
aws rds modify-db-instance \
    --db-instance-identifier your-db-instance-id \
    --master-user-password your_new_password \
    --apply-immediately
```

#### Step 2: Update .env File

```bash
cd ~/workspace
nano .env

# Update:
DB_HOST=your-rds-endpoint.region.rds.amazonaws.com
DB_PASSWORD=your_new_password
DB_SSL=true  # RDS requires SSL
```

#### Step 3: Restart Application

```bash
docker-compose -f docker-compose.ecr.yml restart api
```

### Option C: Create New Database User (If User Doesn't Exist)

If `hts_user` doesn't exist, create it:

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create user and database
CREATE USER hts_user WITH PASSWORD 'your_secure_password';
CREATE DATABASE hts OWNER hts_user;
GRANT ALL PRIVILEGES ON DATABASE hts TO hts_user;

# Exit
\q
```

## Complete Setup Checklist

### For Local PostgreSQL on EC2:

```bash
# 1. Install PostgreSQL (if not installed)
sudo yum install postgresql postgresql-server -y  # Amazon Linux
# OR
sudo apt install postgresql postgresql-contrib -y  # Ubuntu

# 2. Initialize and start PostgreSQL
sudo postgresql-setup initdb  # Amazon Linux
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 3. Create database and user
sudo -u postgres psql << EOF
CREATE DATABASE hts;
CREATE USER hts_user WITH PASSWORD 'your_secure_password';
ALTER DATABASE hts OWNER TO hts_user;
GRANT ALL PRIVILEGES ON DATABASE hts TO hts_user;
\q
EOF

# 4. Configure PostgreSQL to allow local connections
sudo nano /var/lib/pgsql/data/pg_hba.conf
# Add or modify:
# local   all             all                                     md5
# host    all             all             127.0.0.1/32            md5

# 5. Restart PostgreSQL
sudo systemctl restart postgresql

# 6. Update .env
cd ~/workspace
nano .env
# Set: DB_PASSWORD=your_secure_password
```

## Security Best Practices

1. **Use Strong Passwords:**
   - Minimum 12 characters
   - Mix of uppercase, lowercase, numbers, special characters
   - Don't use dictionary words

2. **Don't Commit .env:**
   - Never commit `.env` to git
   - Use AWS Secrets Manager for production

3. **Limit Database Access:**
   - Only allow connections from localhost (for local DB)
   - Use security groups for RDS
   - Enable SSL for RDS

4. **Regular Password Rotation:**
   - Change passwords periodically
   - Update both database and .env file

## Troubleshooting

### "Password authentication failed"

**Check:**
```bash
# Verify password in .env
cat ~/workspace/.env | grep DB_PASSWORD

# Test connection
psql -h localhost -U hts_user -d hts
# Enter password when prompted
```

### "User does not exist"

**Solution:**
```bash
sudo -u postgres psql -c "\du"  # List users
# Create user if missing (see Option C above)
```

### "Database does not exist"

**Solution:**
```bash
sudo -u postgres psql -c "\l"  # List databases
# Create database if missing (see Option C above)
```

## Quick Reference

**Change password (local PostgreSQL):**
```bash
sudo -u postgres psql -c "ALTER USER hts_user WITH PASSWORD 'new_password';"
nano ~/workspace/.env  # Update DB_PASSWORD
docker-compose -f docker-compose.ecr.yml restart api
```

**Change password (RDS):**
```bash
# Via AWS Console or CLI (see Option B above)
nano ~/workspace/.env  # Update DB_PASSWORD
docker-compose -f docker-compose.ecr.yml restart api
```

## Summary

1. **Set password in PostgreSQL** (or RDS)
2. **Update `.env` file** with the password
3. **Restart application** to pick up new password

That's it! 🎯

