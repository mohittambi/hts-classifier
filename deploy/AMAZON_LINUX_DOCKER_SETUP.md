# Docker Installation for Amazon Linux

## Install Docker on Amazon Linux

### Step 1: Install Docker

```bash
# Update system
sudo yum update -y

# Install Docker
sudo yum install docker -y

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker

# Add ec2-user to docker group (so you don't need sudo)
sudo usermod -aG docker ec2-user

# Verify installation
docker --version
```

### Step 2: Install Docker Compose

```bash
# Download Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose

# Make it executable
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker-compose --version
```

### Step 3: Logout and Login Again

**Important:** After adding user to docker group, you need to logout and login again for changes to take effect.

```bash
# Logout
exit

# SSH back in
ssh ec2-user@your-ec2-ip
```

### Step 4: Verify Docker Works Without Sudo

```bash
# Test Docker (should work without sudo)
docker ps

# Test Docker Compose
docker-compose --version
```

## Alternative: Install Docker Compose via pip (if above doesn't work)

```bash
# Install pip if not installed
sudo yum install python3-pip -y

# Install Docker Compose via pip
sudo pip3 install docker-compose
```

## Complete Setup Script

Run this complete setup:

```bash
# Install Docker
sudo yum update -y
sudo yum install docker -y
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify
docker --version
docker-compose --version

# Logout and login again, then test
docker ps
```

## Troubleshooting

### "Permission denied" when running docker

**Solution:** Logout and login again after adding user to docker group:
```bash
exit
# SSH back in
ssh ec2-user@your-ec2-ip
```

### "Docker daemon not running"

**Solution:**
```bash
sudo systemctl start docker
sudo systemctl status docker
```

### "docker-compose: command not found"

**Solution:** Check if it's in PATH:
```bash
which docker-compose
# If not found, use full path:
/usr/local/bin/docker-compose --version
```

## After Installation

Once Docker is installed, continue with deployment:

```bash
cd ~/workspace
./deploy/deploy-from-ecr.sh v1.0.0
```

