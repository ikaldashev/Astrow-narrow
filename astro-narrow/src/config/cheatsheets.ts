// One command per line: command # what it does
export const cheatsheets: Record<string, string> = {
'PowerShell': String.raw`
Get-Help Get-Process -Examples # Usage examples
Get-Command *net* # Find commands
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 # Top CPU
Get-Service | Where-Object Status -eq Running # Running services
Restart-Service -Name Spooler # Restart a service
Get-ChildItem -Recurse -Filter *.log # Find files
Select-String -Path *.log -Pattern "error" # Search in files
Get-Content app.log -Tail 50 -Wait # Follow a log
Test-NetConnection example.com -Port 443 # Test a port
Resolve-DnsName example.com # DNS lookup
Get-NetIPConfiguration # IP settings
Get-ComputerInfo # System details
Get-HotFix | Sort-Object InstalledOn -Descending # Installed updates
Get-LocalUser # Local users
Get-LocalGroupMember -Group Administrators # Local admins
Get-ExecutionPolicy -List # Script policies
Export-Csv -Path out.csv -NoTypeInformation # Save piped output
Invoke-Command -ComputerName PC01 -ScriptBlock { hostname } # Run remotely
Get-FileHash .\file.exe # SHA256 of a file
Get-PSDrive -PSProvider FileSystem # Disk space
Get-Alias # Aliases
Get-Member -InputObject (Get-Date) # Object members
Get-Module -ListAvailable # Installed modules
Install-Module NAME -Scope CurrentUser # Install module
Update-Help # Refresh help
Get-History # Command history
$PSVersionTable # PowerShell version
Get-ChildItem Env: # Environment variables
Set-Location C:\Temp # Change folder
New-Item -ItemType Directory -Path C:\Temp\new # New folder
Copy-Item a.txt b.txt # Copy
Move-Item a.txt C:\Temp # Move
Rename-Item a.txt b.txt # Rename
Test-Path C:\Temp # Path exists
Compare-Object (gc a.txt) (gc b.txt) # Compare files
Compress-Archive -Path folder -DestinationPath a.zip # Zip
Expand-Archive a.zip -DestinationPath out # Unzip
Import-Csv users.csv # Read CSV
Get-Content a.json | ConvertFrom-Json # Read JSON
Get-Process | ConvertTo-Json -Depth 2 # Write JSON
Get-Process | Out-File out.txt # Save text
Get-Process | Format-Table -AutoSize # Table view
Get-Process | Measure-Object WorkingSet -Sum # Total memory
Get-Process | Group-Object Name # Group results
Stop-Process -Name notepad # End process
Start-Service -Name Spooler # Start service
Get-Volume # Volumes
Get-PhysicalDisk # Disk health
Get-CimInstance Win32_BIOS # BIOS and serial
(Get-CimInstance Win32_OperatingSystem).LastBootUpTime # Last boot
Get-WindowsOptionalFeature -Online # Windows features
Get-Package # Installed packages
Get-PnpDevice -Status Error # Problem devices
Get-WinEvent -LogName System -MaxEvents 50 # System events
Invoke-WebRequest URL -OutFile file # Download
Invoke-RestMethod URL # Call an API
Enter-PSSession -ComputerName PC01 # Remote shell
Start-Job -ScriptBlock { Get-Process } # Background job
Get-Job | Receive-Job # Job output
Start-Transcript -Path C:\Temp\session.txt # Record session`,
'Incident response': String.raw`
Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine # Processes
Get-NetTCPConnection -State Established # Active connections
Get-NetTCPConnection -State Listen # Listening ports
Get-DnsClientCache # Recent DNS lookups
query user # Logged-on users
Get-LocalUser | Select-Object Name,Enabled,LastLogon # Account activity
Get-LocalGroupMember -Group Administrators # Local admins
Get-ScheduledTask | Where-Object State -ne Disabled # Scheduled tasks
Get-CimInstance Win32_Service | Select-Object Name,StartMode,PathName # Service paths
Get-CimInstance Win32_StartupCommand # Startup entries
Get-ItemProperty HKLM:\Software\Microsoft\Windows\CurrentVersion\Run # Machine Run key
Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Run # User Run key
Get-CimInstance -Namespace root\subscription -ClassName __EventFilter # WMI persistence
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624} -MaxEvents 20 # Logons
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents 20 # Failed logons
Get-WinEvent -FilterHashtable @{LogName='System';Id=7045} # New services
Get-FileHash C:\path\file.exe # Hash a suspect file
Get-AuthenticodeSignature C:\path\file.exe # Check signature
Get-MpThreatDetection # Defender detections
wevtutil epl Security C:\IR\security.evtx # Export Security log
Get-Date -Format o # Record collection time
hostname # Record host name
systeminfo # OS and patch details
Get-Process | Where-Object Path -like "*\Temp\*" # Running from Temp
Get-Process | Select-Object Name,Id,Path,StartTime # Process paths
tasklist /svc # Services per process
tasklist /m # Loaded DLLs
netstat -abno # Connections with binaries
Get-NetUDPEndpoint # UDP listeners
Get-NetNeighbor # Neighbor cache
route print # Routes
Get-Content C:\Windows\System32\drivers\etc\hosts # Hosts file
netsh interface portproxy show all # Port forwards
netsh winhttp show proxy # Proxy settings
Get-NetFirewallRule -Enabled True -Direction Inbound # Inbound rules
Get-SmbShare # Shares
Get-SmbSession # Inbound SMB sessions
Get-SmbConnection # Outbound SMB
qwinsta # Sessions
net localgroup "Remote Desktop Users" # RDP users
cmdkey /list # Stored credential names
schtasks /query /fo LIST /v # Task details
Get-CimInstance Win32_Service | Where-Object PathName -like "*\Users\*" # User-path services
driverquery /v # Drivers
Get-CimInstance -Namespace root\subscription -ClassName CommandLineEventConsumer # WMI consumers
Get-CimInstance -Namespace root\subscription -ClassName __FilterToConsumerBinding # WMI bindings
Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup" # User startup
Get-ChildItem C:\Users\*\Downloads -Recurse -File # Downloads
Get-ChildItem C:\Windows\Prefetch # Execution traces
Get-ChildItem $env:TEMP -Recurse -Include *.exe,*.dll,*.ps1 # Temp binaries
Get-Item file.exe -Stream * # Alternate data streams
Get-Content file.exe -Stream Zone.Identifier # Download origin
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4688} -MaxEvents 50 # Process creation
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4720} # Accounts created
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4732} # Local group additions
Get-WinEvent -FilterHashtable @{LogName='Security';Id=1102} # Log cleared
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-PowerShell/Operational';Id=4104} -MaxEvents 50 # Script blocks
Get-MpComputerStatus # Defender status
Get-MpPreference | Select-Object Exclusion* # Defender exclusions
wevtutil epl System C:\IR\system.evtx # Export System log`,
'Docker': String.raw`
docker ps -a # All containers
docker images # Local images
docker pull nginx:stable # Download an image
docker run -d --name web -p 8080:80 nginx:stable # Run in background
docker stop web # Stop
docker start web # Start
docker restart web # Restart
docker rm web # Remove stopped container
docker rmi nginx:stable # Remove image
docker logs -f --tail 100 web # Follow logs
docker exec -it web sh # Shell inside
docker inspect web # Full details
docker stats # Live resource use
docker cp web:/etc/nginx/nginx.conf . # Copy file out
docker build -t myapp . # Build image
docker compose up -d # Start stack
docker compose down # Stop stack
docker compose logs -f # Stack logs
docker network ls # Networks
docker system df # Disk usage`,
'Linux admin': String.raw`
ls -lah # List files
find /var/log -name "*.log" -mtime -1 # Recently changed logs
grep -rin "error" /var/log # Search text
tail -f /var/log/syslog # Follow a log
journalctl -u ssh --since today # Service logs
systemctl status ssh # Service status
sudo systemctl restart ssh # Restart service
ps aux --sort=-%cpu | head # Top CPU
top # Live processes
df -h # Disk space
du -sh * # Folder sizes
free -h # Memory
ip a # IP addresses
ss -tulpn # Listening ports
curl -I https://example.com # HTTP headers
chmod 640 file # Set permissions
chown user:group file # Change owner
last -n 20 # Recent logins
crontab -l # Scheduled jobs
tar -czf backup.tar.gz folder/ # Archive a folder
## CPU
uptime # Load averages
nproc # CPU count
lscpu # CPU details
mpstat -P ALL 1 5 # Per-core use (sysstat)
pidstat 1 5 # CPU per process (sysstat)
top -H -p PID # Threads of a process
## Memory
vmstat 1 5 # Memory, swap, CPU
ps aux --sort=-%mem | head # Top memory users
cat /proc/meminfo # Memory details
swapon --show # Swap devices
sudo dmesg -T | grep -i "out of memory" # OOM kills
## Storage
lsblk -f # Disks and filesystems
df -i # Inode use
sudo du -xh / --max-depth=1 | sort -h # Largest folders
sudo lsof +L1 # Deleted files still open
iostat -xz 1 5 # Disk latency (sysstat)
findmnt # Mounted filesystems
sudo smartctl -a /dev/sda # Disk health (smartmontools)
## Network
ip route # Routing table
ping -c 4 1.1.1.1 # Reachability
dig example.com # DNS lookup
tracepath example.com # Path to host
sudo tcpdump -ni any port 443 -c 20 # Capture packets
## Services and boot
systemctl --failed # Failed services
journalctl -p err -b # Errors since boot
journalctl -b -1 -e # End of previous boot log
sudo dmesg -T | tail -50 # Kernel messages
systemd-analyze blame # Slow boot units
sudo lsof -i :80 # Who uses a port
sudo strace -p PID # Trace a process
## Users and packages
id # Your user and groups
who # Logged-in users
sudo -l # Sudo rights
getent passwd # Accounts
sudo usermod -aG GROUP USER # Add to group
sudo passwd -l USER # Lock password
apt list --upgradable # Updates (Debian)
sudo apt update # Refresh packages (Debian)
uname -a # Kernel
cat /etc/os-release # Distribution`,
'Networking (Windows)': String.raw`
ipconfig /all # IP settings
ipconfig /flushdns # Clear DNS cache
ipconfig /renew # Renew DHCP lease
ping 1.1.1.1 # Reachability
tracert example.com # Path to host
pathping example.com # Loss per hop
nslookup example.com # DNS lookup
netstat -ano # Connections with PIDs
arp -a # ARP table
route print # Routing table
getmac /v # MAC addresses
hostname # Computer name
Get-NetAdapter # Network adapters
Get-DnsClientServerAddress # DNS servers
Test-NetConnection example.com -TraceRoute # Trace route
netsh wlan show interfaces # Wi-Fi status
netsh winhttp show proxy # System proxy
netsh advfirewall show allprofiles # Firewall state
net use # Mapped drives
curl.exe -I https://example.com # HTTP headers`,
'Git': String.raw`
git clone URL # Copy a repository
git status # Current state
git add -p # Stage in pieces
git commit -m "message" # Commit
git pull --rebase # Update branch
git push # Upload commits
git switch -c feature # New branch
git switch main # Change branch
git branch -a # All branches
git merge feature # Merge branch
git log --oneline --graph # History
git diff # Unstaged changes
git diff --staged # Staged changes
git restore --staged FILE # Unstage
git stash push -u # Shelve changes
git stash pop # Restore shelved
git revert COMMIT # Undo safely
git tag -a v1.0 -m "v1.0" # Tag release
git remote -v # Remotes
git blame FILE # Who changed a line`,
'Active Directory': String.raw`
Get-ADUser -Identity jdoe -Properties * # User details
Get-ADUser -Filter 'Enabled -eq $false' # Disabled users
Search-ADAccount -LockedOut # Locked accounts
Unlock-ADAccount -Identity jdoe # Unlock user
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 # Inactive accounts
Search-ADAccount -PasswordExpired # Expired passwords
Get-ADGroupMember "Domain Admins" -Recursive # Domain admins
Get-ADPrincipalGroupMembership jdoe # User's groups
Get-ADComputer -Filter * -Properties OperatingSystem # Computers
Get-ADDomain # Domain info
Get-ADForest # Forest info
Get-ADDomainController -Filter * # Domain controllers
Get-ADDefaultDomainPasswordPolicy # Password policy
gpresult /r # Applied policies
gpupdate /force # Refresh policy
repadmin /replsummary # Replication health
dcdiag /v # DC diagnostics
nltest /dsgetdc:DOMAIN # Find a DC
klist # Kerberos tickets
whoami /groups # Your groups`,
'Kubernetes': String.raw`
kubectl get nodes -o wide # Nodes
kubectl get pods -A # All pods
kubectl get deploy # Deployments
kubectl get svc # Services
kubectl get ingress -A # Ingress rules
kubectl describe pod POD # Pod details
kubectl logs -f POD # Follow logs
kubectl logs POD --previous # Crashed container logs
kubectl exec -it POD -- sh # Shell inside
kubectl get events --sort-by=.lastTimestamp # Recent events
kubectl top pods # Pod usage (metrics server)
kubectl apply -f app.yaml # Apply manifest
kubectl diff -f app.yaml # Preview changes
kubectl rollout status deploy/NAME # Rollout progress
kubectl rollout restart deploy/NAME # Restart pods
kubectl rollout undo deploy/NAME # Roll back
kubectl scale deploy/NAME --replicas=3 # Scale
kubectl port-forward svc/NAME 8080:80 # Local access
kubectl config get-contexts # Clusters
kubectl auth can-i --list # Your permissions`,
'Entra and Intune': String.raw`
Install-Module Microsoft.Graph -Scope CurrentUser # Install Graph
Connect-MgGraph -Scopes "User.Read.All" # Sign in
Get-MgContext # Session and scopes
Disconnect-MgGraph # Sign out
Get-MgUser -All # Users
Get-MgUser -UserId user@domain.com # One user
Get-MgGroup -All # Groups
Get-MgGroupMember -GroupId ID -All # Group members
Get-MgDevice -All # Entra devices
Get-MgDeviceManagementManagedDevice -All # Intune devices
Get-MgIdentityConditionalAccessPolicy # CA policies
Get-MgAuditLogSignIn -Top 20 # Sign-ins
Get-MgAuditLogDirectoryAudit -Top 20 # Audit log
Get-MgSubscribedSku # Licences
Get-MgDirectoryRole # Active roles
Find-MgGraphCommand -Command Get-MgUser # Needed permissions
dsregcmd /status # Device join state
dsregcmd /refreshprt # Refresh sign-in token
mdmdiagnosticstool.exe -out C:\Temp\mdm # MDM report
Restart-Service IntuneManagementExtension # Force app check-in`,
'grep and search': String.raw`
grep -r "word" . # All files in all subfolders
grep -ri "word" . # Ignore case
grep -rn "word" . # Show line numbers
grep -rw "word" . # Whole word only
grep -rl "word" . # File names with a match
grep -rL "word" . # File names without a match
grep -rc "word" . # Matching lines per file
grep -v "word" file # Lines without the word
grep -x "word" file # Whole line must match
grep -F "a.b[1]" file # Literal text
grep -E "error|fail" file # Either word
grep -rE "([0-9]{1,3}\.){3}[0-9]{1,3}" . # IP-like strings
grep -o "word" file # Only the match
grep -A 3 "word" file # 3 lines after
grep -B 3 "word" file # 3 lines before
grep -C 3 "word" file # 3 lines around
grep -m 5 "word" file # Stop after 5 matches
grep -H "word" file # Show file name
grep -h "word" *.log # Hide file names
grep -rI "word" . # Skip binary files
grep -rs "word" /etc # Hide read errors
grep -r --include="*.conf" "word" . # Only these files
grep -r --exclude="*.log" "word" . # Skip these files
grep -r --exclude-dir=node_modules "word" . # Skip a folder
grep -f patterns.txt file # Patterns from a file
grep --color=always "word" file | less -R # Colour in pager
zgrep "word" file.gz # Search compressed
find . -type f -name "*.txt" -exec grep -Hn "word" {} + # Find then grep
Get-ChildItem -Recurse -File | Select-String "word" # PowerShell equivalent
findstr /s /i /n "word" *.* # Windows cmd equivalent`,
'Cisco networking': String.raw`
## Basics
enable # Privileged mode
configure terminal # Config mode
show version # IOS and uptime
show inventory # Hardware and serials
show running-config # Active config
show startup-config # Saved config
copy running-config startup-config # Save config
show history # Command history
terminal length 0 # No paging
show clock # Device time
## Interfaces
show ip interface brief # Status and IPs
show interfaces status # Switch ports
show interfaces description # Port descriptions
show interfaces counters errors # Port errors
interface GigabitEthernet0/1 # Select port
description TEXT # Label port
shutdown # Disable port
no shutdown # Enable port
## VLANs and switching
show vlan brief # VLANs
show interfaces trunk # Trunks
switchport mode access # Access port
switchport access vlan 10 # Assign VLAN
switchport mode trunk # Trunk port
switchport trunk allowed vlan add 20 # Allow VLAN
show mac address-table # MAC table
show spanning-tree # STP state
spanning-tree portfast # Edge port
show etherchannel summary # Port channels
## Routing
show ip route # Routing table
ip route 10.0.0.0 255.255.255.0 192.168.1.1 # Static route
show ip protocols # Routing protocols
show ip ospf neighbor # OSPF neighbors
show ip ospf interface brief # OSPF ports
show ip eigrp neighbors # EIGRP neighbors
show ip bgp summary # BGP peers
show standby brief # HSRP state
show arp # ARP table
show ip nat translations # NAT table
## Security
show access-lists # ACL hits
show ip interface GigabitEthernet0/1 # Applied ACLs
show port-security # Port security
switchport port-security # Enable port security
show ip dhcp snooping # DHCP snooping
show authentication sessions # 802.1X sessions
show crypto isakmp sa # VPN phase 1
show crypto ipsec sa # VPN phase 2
show users # Logged-in users
show ip ssh # SSH settings
## Troubleshooting
ping 8.8.8.8 # Reachability
traceroute 8.8.8.8 # Path
show logging # Device log
show cdp neighbors detail # Cisco neighbors
show lldp neighbors # LLDP neighbors
show processes cpu sorted # CPU use
show memory statistics # Memory
show environment all # Power and temperature
show ip dhcp binding # DHCP leases
show ntp status # Time sync`,
};
