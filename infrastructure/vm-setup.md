# VirtualBox VM Setup Guide

This guide will help you set up 3 Ubuntu VMs in VirtualBox for the distributed whiteboard cluster.

## Prerequisites

- VirtualBox installed on your host machine
- Ubuntu 22.04 LTS ISO image
- At least 8GB RAM available (2GB per VM minimum)
- Sufficient disk space (20GB per VM minimum)

## VM Configuration

### General Settings for All VMs

1. **Create New VM**
   - Name: `whiteboard-manager` (for manager node)
   - Name: `whiteboard-worker1` (for first worker)
   - Name: `whiteboard-worker2` (for second worker)
   - Type: Linux
   - Version: Ubuntu (64-bit)

2. **Memory**
   - Allocate: 2048 MB (2GB) minimum
   - Recommended: 4096 MB (4GB) for better performance

3. **Hard Disk**
   - Create a virtual hard disk now
   - VDI (VirtualBox Disk Image)
   - Dynamically allocated
   - Size: 20 GB minimum

4. **Network Settings**
   - Adapter 1: NAT (for internet access during setup)
   - Adapter 2: Internal Network
     - Name: `whiteboard-cluster` (same for all VMs)

5. **System Settings**
   - Boot Order: Optical, Hard Disk
   - Enable PAE/NX if available
   - Enable VT-x/AMD-V

## Ubuntu Installation

For each VM:

1. **Attach Ubuntu ISO**
   - Settings → Storage → Controller: IDE
   - Click disk icon → Choose Virtual Optical Disk File
   - Select your Ubuntu 22.04 ISO

2. **Install Ubuntu**
   - Start the VM
   - Follow Ubuntu installation wizard
   - Create user account (remember credentials)
   - Choose "Minimal Installation" or "Normal Installation"
   - Complete installation and reboot

3. **Post-Installation Setup**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install essential tools
   sudo apt install -y curl wget git vim net-tools
   
   # Set static IP (optional but recommended)
   # Edit /etc/netplan/00-installer-config.yaml
   ```

## Network Configuration

### Static IP Setup (Recommended)

Edit network configuration for each VM:

```bash
sudo nano /etc/netplan/00-installer-config.yaml
```

**Manager Node (whiteboard-manager):**
```yaml
network:
  version: 2
  ethernets:
    enp0s3:  # NAT adapter (internet)
      dhcp4: true
    enp0s8:  # Internal network
      dhcp4: false
      addresses:
        - 192.168.100.10/24
```

**Worker Node 1 (whiteboard-worker1):**
```yaml
network:
  version: 2
  ethernets:
    enp0s3:  # NAT adapter (internet)
      dhcp4: true
    enp0s8:  # Internal network
      dhcp4: false
      addresses:
        - 192.168.100.11/24
```

**Worker Node 2 (whiteboard-worker2):**
```yaml
network:
  version: 2
  ethernets:
    enp0s3:  # NAT adapter (internet)
      dhcp4: true
    enp0s8:  # Internal network
      dhcp4: false
      addresses:
        - 192.168.100.12/24
```

Apply changes:
```bash
sudo netplan apply
```

### Verify Network Connectivity

On each VM, test connectivity:
```bash
# Ping manager from workers
ping 192.168.100.10

# Check hostname
hostname
```

## Hostname Configuration

Set unique hostnames:

**Manager:**
```bash
sudo hostnamectl set-hostname manager
echo "192.168.100.10 manager" | sudo tee -a /etc/hosts
```

**Worker 1:**
```bash
sudo hostnamectl set-hostname worker1
echo "192.168.100.11 worker1" | sudo tee -a /etc/hosts
```

**Worker 2:**
```bash
sudo hostnamectl set-hostname worker2
echo "192.168.100.12 worker2" | sudo tee -a /etc/hosts
```

## Firewall Configuration

Allow Docker Swarm ports:

```bash
sudo ufw allow 2377/tcp    # Swarm management
sudo ufw allow 7946/tcp    # Container network discovery
sudo ufw allow 7946/udp    # Container network discovery
sudo ufw allow 4789/udp    # Overlay network traffic
sudo ufw allow 3000/tcp    # Whiteboard app
sudo ufw allow 9090/tcp    # Prometheus
sudo ufw allow 3001/tcp    # Grafana
sudo ufw enable
```

## Next Steps

After completing VM setup, proceed to [docker-swarm-setup.md](./docker-swarm-setup.md) to configure Docker Swarm.

## Troubleshooting

### VM cannot access internet
- Check NAT adapter is enabled and first in boot order
- Verify network adapter settings in VirtualBox

### VMs cannot ping each other
- Ensure all VMs use the same Internal Network name
- Check IP addresses are in the same subnet
- Verify firewall rules allow ICMP

### Hostname resolution fails
- Add entries to /etc/hosts on each VM
- Ensure hostnames match in /etc/hostname

