# Docker Swarm Setup Guide

This guide covers setting up Docker and Docker Swarm on your 3 Ubuntu VMs.

## Install Docker on All VMs

Run these commands on **each VM** (manager and workers):

```bash
# Remove old versions
sudo apt remove -y docker docker-engine docker.io containerd runc

# Update package index
sudo apt update

# Install prerequisites
sudo apt install -y \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# Add Docker's official GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Set up repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker Engine
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Add user to docker group (replace 'youruser' with your username)
sudo usermod -aG docker $USER

# Enable Docker to start on boot
sudo systemctl enable docker
sudo systemctl start docker

# Verify installation
docker --version
docker compose version
```

**Important:** Log out and log back in (or run `newgrp docker`) for group changes to take effect.

## Initialize Swarm on Manager Node

On the **manager VM only**:

```bash
# Get manager's IP address (use the internal network IP)
ip addr show enp0s8  # or check with: hostname -I

# Initialize Swarm (replace with your manager's internal IP)
docker swarm init --advertise-addr 192.168.100.10

# Save the join token for workers
# You'll see output like:
# docker swarm join --token SWMTKN-1-xxxxx 192.168.100.10:2377
```

**Save the join command** - you'll need it for the worker nodes!

## Join Worker Nodes to Swarm

On **each worker VM**:

```bash
# Use the join command from manager output
# Replace with your actual token and manager IP
docker swarm join --token SWMTKN-1-xxxxx 192.168.100.10:2377
```

If you need to retrieve the join token later:

**On Manager:**
```bash
# Get worker token
docker swarm join-token worker

# Get manager token (if needed)
docker swarm join-token manager
```

## Verify Swarm Status

On the **manager node**:

```bash
# List all nodes
docker node ls

# You should see:
# ID                            HOSTNAME   STATUS    AVAILABILITY   MANAGER STATUS   ENGINE VERSION
# xxxxx *   manager    Ready     Active         Leader           24.0.x
# yyyyy     worker1    Ready     Active                          24.0.x
# zzzzz     worker2    Ready     Active                          24.0.x
```

## Create Overlay Network

On the **manager node**:

```bash
# Create overlay network for the whiteboard app
docker network create --driver overlay --attachable whiteboard-network

# Verify network creation
docker network ls
```

## Build and Push Docker Image

### Option 1: Build on Manager Node

On the **manager node**, navigate to project directory:

```bash
# Build the image
cd /path/to/distributed-whiteboard-cloud/whiteboard-app
docker build -f backend/Dockerfile -t whiteboard-app:latest .

# Tag for registry (if using private registry)
# docker tag whiteboard-app:latest your-registry/whiteboard-app:latest
# docker push your-registry/whiteboard-app:latest
```

### Option 2: Build on Each Node

If not using a registry, build the image on each node:

```bash
# On manager and each worker
cd /path/to/distributed-whiteboard-cloud/whiteboard-app
docker build -f backend/Dockerfile -t whiteboard-app:latest .
```

## Deploy Stack

On the **manager node**:

```bash
# Navigate to deployment directory
cd /path/to/distributed-whiteboard-cloud/deployment

# Deploy the stack
docker stack deploy -c swarm-deploy.yml whiteboard

# Check service status
docker service ls

# View service details
docker service ps whiteboard_whiteboard

# View logs
docker service logs whiteboard_whiteboard
```

## Scale Services

Scale the whiteboard service:

```bash
# Scale to 5 replicas
docker service scale whiteboard_whiteboard=5

# Check distribution across nodes
docker service ps whiteboard_whiteboard
```

## Access the Application

The whiteboard app will be available on port 3000 of any node:

- Manager: `http://192.168.100.10:3000`
- Worker 1: `http://192.168.100.11:3000`
- Worker 2: `http://192.168.100.12:3000`

Or use the manager's external IP if configured.

## Useful Swarm Commands

```bash
# List all services
docker service ls

# Inspect a service
docker service inspect whiteboard_whiteboard

# Update service
docker service update --replicas 3 whiteboard_whiteboard

# Remove service
docker service rm whiteboard_whiteboard

# Remove stack
docker stack rm whiteboard

# View node details
docker node inspect <node-id>

# Drain a node (prepare for maintenance)
docker node update --availability drain worker1

# Make node active again
docker node update --availability active worker1
```

## Troubleshooting

### Worker cannot join swarm
- Verify firewall allows port 2377
- Check manager IP is correct
- Ensure token hasn't expired
- Check network connectivity: `ping <manager-ip>`

### Services not starting
- Check logs: `docker service logs <service-name>`
- Verify image exists on all nodes
- Check overlay network: `docker network inspect whiteboard-network`
- Verify Redis is running: `docker service ps whiteboard_redis`

### Cannot access application
- Check service is running: `docker service ps whiteboard_whiteboard`
- Verify port mapping: `docker service inspect whiteboard_whiteboard`
- Check firewall rules allow port 3000
- Test from within container: `docker exec -it <container-id> wget -O- http://localhost:3000/health`

## Next Steps

After Swarm is set up, proceed to deploy the application using the instructions in the main README.md.

