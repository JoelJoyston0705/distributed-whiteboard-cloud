# 🎨 Distributed Whiteboard Application on Private Cloud

A fully distributed whiteboard application running on Docker Swarm with Redis Pub/Sub synchronization. Draw on any instance and see updates instantly across all nodes!

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start (Local Development)](#quick-start-local-development)
- [Docker Swarm Deployment](#docker-swarm-deployment)
- [Scaling](#scaling)
- [Testing Synchronization](#testing-synchronization)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

This project implements a distributed whiteboard system where:

- **3 Virtual Machines** form a Docker Swarm cluster (1 manager, 2 workers)
- **Node.js backend** with Socket.IO handles real-time communication
- **Redis Pub/Sub** synchronizes state across all nodes
- **HTML5 Canvas** frontend for drawing
- **Docker Swarm** orchestrates container deployment
- **Prometheus + Grafana** for monitoring (optional)

When a user draws on any instance, all nodes receive the update instantly via Redis Pub/Sub. New users automatically receive the complete current whiteboard state.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Swarm Cluster                      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Manager    │  │   Worker 1   │  │   Worker 2   │     │
│  │              │  │              │  │              │     │
│  │ ┌──────────┐ │  │ ┌──────────┐ │  │ ┌──────────┐ │     │
│  │ │Whiteboard│ │  │ │Whiteboard│ │  │ │Whiteboard│ │     │
│  │ │  App     │ │  │ │  App     │ │  │ │  App     │ │     │
│  │ └────┬─────┘ │  │ └────┬─────┘ │  │ └────┬─────┘ │     │
│  │      │       │  │      │       │  │      │       │     │
│  └──────┼───────┘  └──────┼───────┘  └──────┼───────┘     │
│         │                 │                 │              │
│         └─────────────────┼─────────────────┘              │
│                           │                                │
│                    ┌──────▼──────┐                         │
│                    │    Redis     │                         │
│                    │  (Pub/Sub)   │                         │
│                    └─────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- **HTML5** - Structure
- **CSS3** - Styling with modern gradients
- **JavaScript** - Client logic
- **Canvas 2D API** - Drawing functionality
- **Socket.IO Client** - Real-time communication

### Backend
- **Node.js** - Runtime
- **Express** - Web server
- **Socket.IO** - WebSocket server
- **ioredis** - Redis client with Pub/Sub

### Infrastructure
- **Docker** - Containerization
- **Docker Swarm** - Orchestration
- **Redis** - State storage and Pub/Sub
- **Prometheus** - Metrics collection
- **Grafana** - Metrics visualization

## 📁 Project Structure

```
distributed-whiteboard-cloud/
│
├── README.md                          # This file
│
├── whiteboard-app/
│   ├── backend/
│   │   ├── server.js                  # Main server with Socket.IO & Redis
│   │   ├── package.json               # Node.js dependencies
│   │   └── Dockerfile                 # Backend container definition
│   │
│   └── frontend/
│       ├── index.html                 # Frontend HTML
│       ├── app.js                     # Canvas drawing & Socket.IO client
│       └── style.css                  # Styling
│
├── deployment/
│   ├── swarm-deploy.yml               # Docker Swarm stack file
│   └── docker-compose.dev.yml         # Local development compose
│
├── infrastructure/
│   ├── vm-setup.md                    # VirtualBox VM setup guide
│   └── docker-swarm-setup.md          # Docker Swarm configuration
│
└── monitoring/
    ├── docker-compose.monitoring.yml  # Prometheus + Grafana setup
    └── prometheus.yml                 # Prometheus configuration
```

## 🚀 Quick Start (Local Development)

### Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (optional, for local development)

### Step 1: Clone and Navigate

```bash
cd distributed-whiteboard-cloud
```

### Step 2: Start Services Locally

```bash
cd deployment
docker compose -f docker-compose.dev.yml up --build
```

This will:
- Start Redis container
- Build and start the whiteboard app
- Expose the app on `http://localhost:3000`

### Step 3: Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

### Step 4: Test Locally

1. Open multiple browser tabs to `http://localhost:3000`
2. Draw on one tab
3. See the drawing appear on all other tabs instantly!

### Stop Local Development

```bash
docker compose -f docker-compose.dev.yml down
```

## 🐳 Docker Swarm Deployment

### Prerequisites

- 3 Ubuntu VMs set up in VirtualBox
- Docker installed on all VMs
- Docker Swarm initialized

**Follow these guides first:**
1. [VM Setup Guide](./infrastructure/vm-setup.md)
2. [Docker Swarm Setup Guide](./infrastructure/docker-swarm-setup.md)

### Step 1: Prepare Manager Node

On the **manager VM**, clone or copy the project:

```bash
# If using git
git clone <your-repo-url>
cd distributed-whiteboard-cloud

# Or copy files manually to the VM
```

### Step 2: Build Docker Image

On the **manager node**:

```bash
cd whiteboard-app
docker build -f backend/Dockerfile -t whiteboard-app:latest .
```

**Important:** If not using a registry, build the image on **each node** (manager + workers).

### Step 3: Create Overlay Network

On the **manager node**:

```bash
docker network create --driver overlay --attachable whiteboard-network
```

### Step 4: Deploy Stack

On the **manager node**:

```bash
cd deployment
docker stack deploy -c swarm-deploy.yml whiteboard
```

### Step 5: Verify Deployment

```bash
# Check services
docker service ls

# Check service tasks
docker service ps whiteboard_whiteboard

# View logs
docker service logs whiteboard_whiteboard
```

### Step 6: Access the Application

The whiteboard is accessible on port 3000 of any node:

- **Manager:** `http://<manager-ip>:3000`
- **Worker 1:** `http://<worker1-ip>:3000`
- **Worker 2:** `http://<worker2-ip>:3000`

Replace `<manager-ip>`, `<worker1-ip>`, `<worker2-ip>` with your actual VM IP addresses.

## 📈 Scaling

### Scale the Whiteboard Service

On the **manager node**:

```bash
# Scale to 5 replicas
docker service scale whiteboard_whiteboard=5

# Check distribution
docker service ps whiteboard_whiteboard
```

You'll see tasks distributed across all nodes. Each replica can handle connections independently, and all sync via Redis.

### Verify Scaling

1. Check service status:
   ```bash
   docker service ls
   ```

2. View task distribution:
   ```bash
   docker service ps whiteboard_whiteboard
   ```

3. Test by accessing different node IPs - all should work!

## 🧪 Testing Synchronization

### Test Across Multiple Browser Tabs

1. **Open multiple tabs/windows** to different node IPs:
   - Tab 1: `http://<manager-ip>:3000`
   - Tab 2: `http://<worker1-ip>:3000`
   - Tab 3: `http://<worker2-ip>:3000`

2. **Draw on one tab** - you should see the drawing appear on all other tabs instantly!

3. **Clear the board** - all tabs should clear simultaneously.

### Test New User State Sync

1. Open a browser tab and draw something
2. Open a **new incognito/private window** to the same URL
3. The new window should receive the **complete current state** automatically

### Test with Multiple Users

1. Have multiple people connect to different node IPs
2. All drawings should sync across all users in real-time
3. Check browser console (F12) for connection status

## 📊 Monitoring

### Deploy Monitoring Stack

On the **manager node**:

```bash
cd monitoring
docker compose -f docker-compose.monitoring.yml up -d
```

### Access Monitoring UIs

- **Prometheus:** `http://<manager-ip>:9090`
  - Query metrics: `whiteboard_strokes_total`, `whiteboard_connected_clients`
  - View targets: Status → Targets

- **Grafana:** `http://<manager-ip>:3001`
  - Default credentials: `admin` / `admin`
  - Add Prometheus as data source: `http://prometheus:9090`
  - Create dashboards for whiteboard metrics

### Available Metrics

The whiteboard app exposes these metrics at `/metrics`:

- `whiteboard_strokes_total` - Total number of strokes
- `whiteboard_connected_clients` - Current connected clients
- `whiteboard_instance_id` - Instance identifier

### Stop Monitoring

```bash
cd monitoring
docker compose -f docker-compose.monitoring.yml down
```

## 🔧 Troubleshooting

### Service Not Starting

```bash
# Check service status
docker service ps whiteboard_whiteboard

# View detailed logs
docker service logs --tail 100 whiteboard_whiteboard

# Check if Redis is running
docker service ps whiteboard_redis
```

### Cannot Connect to Redis

```bash
# Verify Redis service
docker service ls | grep redis

# Check Redis logs
docker service logs whiteboard_redis

# Test Redis connection from a container
docker run -it --rm --network whiteboard-network redis:7-alpine redis-cli -h redis ping
```

### Drawings Not Syncing

1. **Check Redis connection:**
   ```bash
   docker service logs whiteboard_whiteboard | grep -i redis
   ```

2. **Verify overlay network:**
   ```bash
   docker network inspect whiteboard-network
   ```

3. **Check browser console** (F12) for WebSocket errors

4. **Verify all services are on the same network:**
   ```bash
   docker service inspect whiteboard_whiteboard | grep -A 5 Networks
   ```

### Port Already in Use

If port 3000 is already in use:

1. **Modify swarm-deploy.yml:**
   ```yaml
   ports:
     - "3001:3000"  # Change external port
   ```

2. **Redeploy:**
   ```bash
   docker stack deploy -c swarm-deploy.yml whiteboard
   ```

### Worker Node Issues

```bash
# Check node status
docker node ls

# Inspect a node
docker node inspect <node-id>

# Remove a node (if needed)
docker node rm <node-id>
```

### Reset Everything

```bash
# Remove stack
docker stack rm whiteboard

# Remove network
docker network rm whiteboard-network

# Remove volumes (careful - deletes data!)
docker volume ls
docker volume rm <volume-name>

# Redeploy
docker stack deploy -c swarm-deploy.yml whiteboard
```

## 📝 Key Features

✅ **Real-time Synchronization** - All nodes sync via Redis Pub/Sub  
✅ **State Persistence** - Whiteboard state stored in Redis  
✅ **Horizontal Scaling** - Scale to any number of replicas  
✅ **Load Distribution** - Swarm distributes tasks across nodes  
✅ **Health Checks** - Built-in health endpoints  
✅ **Monitoring Ready** - Prometheus metrics exposed  
✅ **Modern UI** - Beautiful, responsive interface  
✅ **Touch Support** - Works on mobile devices  

## 🎓 How It Works

1. **Client connects** → Server sends initial state from Redis
2. **User draws** → Stroke sent to server via Socket.IO
3. **Server stores** → Stroke added to local memory and Redis
4. **Pub/Sub broadcast** → Redis publishes to all instances
5. **Other instances receive** → Update local memory and broadcast to clients
6. **All clients update** → Canvas redraws with new stroke

## 📄 License

MIT License - feel free to use and modify!

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 📧 Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review infrastructure setup guides
3. Check Docker Swarm and Redis logs

---

**Happy Drawing! 🎨**

