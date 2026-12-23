---
title: "Greenbone (OpenVAS) with Docker: Self-Hosted Vulnerability Scanning"
description: "Deploy Greenbone Community Edition with Docker Compose, run authenticated scans and send the results to VictoriaLogs."
pubDate: 2026-12-22
cover: "/maxresdefault.jpg"
tags: ["Docker", "Linux", "Security", "open-source"]
---

You cannot patch what you do not know about. **Greenbone Community Edition**, widely known as OpenVAS, scans your hosts for known vulnerabilities and ranks them by severity. This guide takes you from an empty folder to scheduled scans with results in your log platform.

![Greenbone architecture](/GOS_architecture.png)

---

## Prerequisites

| Resource | Minimum | Recommended |
| -------- | ------- | ----------- |
| CPU      | 2 cores | 4 cores     |
| RAM      | 4 GB    | 8 GB        |
| Disk     | 20 GB   | 60 GB       |

- A Linux host with Docker Engine and the Compose v2 plugin.
- Written permission to scan every target.

```bash
docker compose version
free -h
df -h /var/lib/docker
```

---

## Step 1: Download the Official Compose File

```bash
mkdir -p ~/greenbone && cd ~/greenbone
curl -f -L -o compose.yaml https://greenbone.github.io/docs/latest/_static/compose.yaml
less compose.yaml
```

The web interface listens on `127.0.0.1` ports `443` and `9392`. If a reverse proxy already uses port 443 on your host, move Greenbone to 8443:

```bash
sed -i 's/127\.0\.0\.1:443:/127.0.0.1:8443:/' compose.yaml
grep -nE '443|9392' compose.yaml
```

---

## Step 2: Start the Stack

```bash
docker compose pull
docker compose up -d
docker compose ps -a
```

Some setup containers run once and show `Exited (0)`. That is normal. Any other exit code needs a look:

```bash
docker compose logs <service-name>
```

---

## Step 3: Change the Default Password

The default login is `admin` / `admin`. Change it immediately.

```bash
read -rsp "New admin password: " GVM_PASS; echo
docker compose exec -u gvmd gvmd gvmd --user=admin --new-password="$GVM_PASS"
unset GVM_PASS
```

---

## Step 4: Open the Web Interface

From your workstation, create an SSH tunnel:

```bash
ssh -N -L 9392:127.0.0.1:9392 user@scanner-host
```

Open `https://127.0.0.1:9392` and accept the self-signed certificate warning.

<!-- SCREENSHOT: login page -->

---

## Step 5: Wait for the Feed

On the first start Greenbone loads a large set of vulnerability tests. This can take from tens of minutes to several hours.

```bash
docker compose logs -f gvmd
```

Check **Administration** > **Feed Status**. Do not trust any scan result until the feeds are current.

<!-- SCREENSHOT: feed status page -->

---

## Step 6: Run Your First Scan

1. Go to **Configuration** > **Targets** and create a target with the IP of a test machine.
2. Go to **Scans** > **Tasks** and create a new task.
3. Choose the target and the **Full and fast** scan config.
4. Press **Start**.

<!-- SCREENSHOT: task running -->

---

## Step 7: Integrate with Linux Hosts (Authenticated Scan)

An authenticated scan logs in and checks installed packages, so it finds much more than a network scan.

On the target host:

```bash
sudo adduser --disabled-password --gecos "" gvmscan
sudo install -d -m 700 -o gvmscan -g gvmscan /home/gvmscan/.ssh
```

On your workstation, create a key pair with a passphrase:

```bash
ssh-keygen -t ed25519 -f gvmscan_key
```

Add the content of `gvmscan_key.pub` to `/home/gvmscan/.ssh/authorized_keys` on the target (owner `gvmscan`, mode `600`). Then:

1. Go to **Configuration** > **Credentials** and create a **Username + SSH Key** credential.
2. Upload the private key and enter the passphrase.
3. Edit the target and select this SSH credential.
![Alternative text description](/feed-openvas.webp)
---

## Step 8: Schedule Scans

1. Go to **Configuration** > **Schedules** and create a weekly schedule outside business hours.
2. Edit your task and select the schedule.


## Updating

```bash
cd ~/greenbone
docker compose pull
docker compose up -d
```

Downloading a new `compose.yaml` overwrites your port change, so apply it again.

---

## Troubleshooting

| Problem                          | What to check                                                   |
| -------------------------------- | --------------------------------------------------------------- |
| Port is already allocated        | `ss -tlnp`, then change the port in `compose.yaml`              |
| Scan finds almost nothing        | Feed still loading, or the authenticated login failed           |
| Task stays at 0%                 | `docker compose restart ospd-openvas`, then start the task again |
| Page does not open remotely      | The interface listens on localhost, so use the SSH tunnel       |

---

## Security Notes

- Keep the web interface off the internet.
- The scanner holds credentials to your hosts, so protect it like an admin workstation.
- Use a separate scan account and key, and never reuse your own.

## Summary

You now have a vulnerability scanner that runs on schedule, checks your Linux hosts from the inside and sends findings to your logs. The value comes from the last two steps of the workflow: fix, then scan again to prove it.