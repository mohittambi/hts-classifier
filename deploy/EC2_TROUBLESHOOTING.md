# EC2 Deployment Troubleshooting

## File Not Found After Upload

### Check if file exists:
```bash
ls -la ~/ec2-deployment-package-*.tar.gz
```

### If file doesn't exist, re-upload:
```bash
# On local machine
scp ec2-deployment-package-20251126-114847.tar.gz ec2-user@ec2-13-203-24-14.ap-south-1.compute.amazonaws.com:~/
```

### Extract with full filename:
```bash
# On EC2 - use the exact filename
tar -xzf ec2-deployment-package-20251126-114847.tar.gz
```

## Common Issues

### 1. Wildcard not expanding
**Solution:** Use the exact filename or list files first:
```bash
ls -la *.tar.gz
tar -xzf ec2-deployment-package-20251126-114847.tar.gz
```

### 2. File not uploaded
**Solution:** Check upload command includes the file:
```bash
# On local - make sure you're in the right directory
ls ec2-deployment-package-*.tar.gz
scp ec2-deployment-package-*.tar.gz ec2-user@your-ec2-hostname:~/
```

### 3. Permission issues
**Solution:** Check file permissions:
```bash
ls -la ~/ec2-deployment-package-*.tar.gz
chmod 644 ~/ec2-deployment-package-*.tar.gz  # If needed
```

## Step-by-Step Fix

```bash
# 1. On EC2 - Check if file exists
ls -la ~/ | grep ec2-deployment

# 2. If file exists, extract with exact name
tar -xzf ~/ec2-deployment-package-20251126-114847.tar.gz

# 3. If file doesn't exist, re-upload from local
# (On local machine)
scp ec2-deployment-package-20251126-114847.tar.gz ec2-user@ec2-13-203-24-14.ap-south-1.compute.amazonaws.com:~/

# 4. Then on EC2, extract
tar -xzf ~/ec2-deployment-package-20251126-114847.tar.gz
```

