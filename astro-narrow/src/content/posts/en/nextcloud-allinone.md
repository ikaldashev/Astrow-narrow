---
title: "Nextcloud All-in-One: Manual Installation with Docker Compose"
description: "Deploy your own Nextcloud with the AIO manual-install files and Docker Compose."
pubDate: 2026-12-22
cover: "/nextcloud.jpeg"
tags: ["Docker", "Linux", "open-source"]
---
 
**Nextcloud** gives you file sync and sharing on your own server. The All-in-One project also offers a **manual installation**, where you manage the Compose file yourself instead of using the AIO master container. You get more control, but updates and backups become your job.
 
 
---
 
## Prerequisites
 
- A Linux server with Docker Engine, the Compose plugin and Git.
- A domain name that points to your server.
- A reverse proxy that handles HTTPS.
 
---
 
## Step 1: Download the Project
 
```bash
cd ~
git clone https://github.com/nextcloud/all-in-one.git
```
 
---
 
## Step 2: Set an Environment Variable
 
Make your life easier with a variable for the Nextcloud folder, so you don't type the long path every time.
 
```bash
echo 'export NEXTCLOUD_HOME="$HOME/all-in-one/manual-install"' >> ~/.bashrc
source ~/.bashrc
 
# Verification
echo "$NEXTCLOUD_HOME"
```
 
The output should be the full path to the `manual-install` folder.
 
---
 
## Step 3: Prepare the Configuration
 
```bash
cd "$NEXTCLOUD_HOME"
cp sample.conf .env
cp latest.yml compose.yaml
chmod 600 .env
nano .env
```
 
Change every value marked with `# TODO!`. Set your domain and time zone, and use a different strong password for each service.
 
With a reverse proxy, also check `APACHE_PORT` (for example `11000`) and `APACHE_IP_BINDING`.
 
---
 
## Step 4: Start Nextcloud
 
```bash
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs -f
```
 
The first start takes a few minutes. Then point your reverse proxy to the Apache port and open your domain. Log in with `admin` and the Nextcloud password from `.env`.
 
---
 
## Updating
 
Back up your data first. Then:
 
```bash
cd "$NEXTCLOUD_HOME"
sudo docker compose down
git pull
diff compose.yaml latest.yml
diff .env sample.conf
```
 
Copy any new settings into your files, then run:
 
```bash
sudo docker compose pull
sudo docker compose up -d
```
 
---
 
## Summary
 
With one variable, two copied files and a few edited values, you have a Nextcloud stack that you fully control. Keep backups and read the release changes before each update.
 