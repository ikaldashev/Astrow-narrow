---
title: "Windows Persistence Methods: Where Attackers Hide and How to Find Them"
description: "A defender's guide to Registry Run keys, scheduled tasks, services, startup folders and WMI subscriptions."
pubDate: 2026-12-23
cover: "/persist_smm.webp"
tags: ["Windows", "Security", "Incident-Response"]
---
 
**Persistence** is how a program, legitimate or malicious, survives a reboot or logoff and runs again. During incident response, finding it is essential: if you remove the malware but leave the trigger, it comes back.
 
---
 
## Registry Run Keys (T1547.001)
 
Run keys start a program when a user logs on. `HKLM` keys apply to all users. `HKCU` keys apply to one user and are stored in that user's `NTUSER.DAT`.
 
```text
HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run
HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce
HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Run
HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce
HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer\Run
HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run
```
 
### Related locations to check
 
| Key (under `SOFTWARE\Microsoft\`) | Why it matters |
| --- | --- |
| `Command Processor` (`AutoRun` value) | Runs a command every time `cmd.exe` starts |
| `Windows\CurrentVersion\Explorer\StartupApproved\Run`, `Run32`, `StartupFolder` | Stores whether a startup item is enabled or disabled |
| `Windows\CurrentVersion\RunNotification` (Windows 11) | Tracks startup app notifications, useful as evidence |
| `Windows\CurrentVersion\RunServices`, `RunServicesOnce` | Legacy Windows 9x keys. Modern Windows does not run them, so entries are unusual |
 
```powershell
$keys = foreach ($hive in 'HKLM', 'HKCU') {
    foreach ($name in 'Run', 'RunOnce') {
        "${hive}:\SOFTWARE\Microsoft\Windows\CurrentVersion\$name"
    }
}
Get-ItemProperty -Path $keys -ErrorAction SilentlyContinue
```
 
`HKCU` shows only the current user. For other users, load their `NTUSER.DAT` or check `HKEY_USERS`.
 
---
 
## Scheduled Tasks (T1053.005)
 
Scheduled tasks run actions on triggers such as a time, a system event or a user logon.
 
Task files are stored in `C:\Windows\System32\Tasks`.
 
```powershell
Get-ScheduledTask | Where-Object TaskPath -notlike '\Microsoft\*' |
    Select-Object TaskPath, TaskName, State,
        @{n='Action'; e={ $_.Actions.Execute + ' ' + $_.Actions.Arguments }}
```
 
Attackers can also hide tasks under `\Microsoft\`, so review that folder too.
 
---
 
## Services (T1543.003)
 
A service can start at boot and restart after failure, often with SYSTEM rights. Attackers create new services or change existing ones.
 
```text
HKLM\SYSTEM\CurrentControlSet\Services
```
 
Check the `ImagePath` value (what runs) and `Start` (`0x02` means automatic start). For services hosted by `svchost.exe`, also check `Parameters\ServiceDll`.
 
```powershell
Get-CimInstance Win32_Service |
    Where-Object { $_.StartMode -eq 'Auto' -and $_.PathName -notlike '*\Windows\*' } |
    Select-Object Name, State, StartName, PathName
```
 
This is a quick filter, not proof. Malicious files can live inside the Windows folder too.
 
---
 
## Startup Folders (T1547.001)
 
Anything placed here runs at logon.
 
```text
C:\Users\<username>\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup
C:\ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp
```
 
```powershell
Get-ChildItem -Force -ErrorAction SilentlyContinue `
    'C:\Users\*\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup',
    'C:\ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp'
```
 
---
 
## WMI Event Subscriptions (T1546.003)
 
WMI persistence uses three objects stored in the WMI repository:
 
1. **Event filter:** when to run.
2. **Event consumer:** what to run.
3. **Binding:** connects the two.
 
It is stealthy because it does not use Run keys or the startup folders. Script consumers run in `scrcons.exe`, and command line consumers start processes from `WmiPrvSE.exe`.
 
```powershell
$ns = 'root\subscription'
Get-CimInstance -Namespace $ns -ClassName __EventFilter |
    Format-List Name, Query
Get-CimInstance -Namespace $ns -ClassName CommandLineEventConsumer |
    Format-List Name, CommandLineTemplate, ExecutablePath
Get-CimInstance -Namespace $ns -ClassName ActiveScriptEventConsumer |
    Format-List Name, ScriptingEngine, ScriptText
Get-CimInstance -Namespace $ns -ClassName __FilterToConsumerBinding |
    Format-List Filter, Consumer
Get-CimInstance -Namespace $ns -ClassName __TimerInstruction |
    Format-List *
```
 
Some entries are legitimate, such as `SCM Event Log Filter`. Compare with a clean machine.
 
---
 
## What to Monitor
 
| Activity | Event source |
| --- | --- |
| Registry autostart changes | Sysmon 12, 13, 14 |
| Scheduled task created | Security 4698 |
| Service installed | System 7045 |
| File added to a startup folder | Sysmon 11 |
| WMI subscription | Sysmon 19, 20, 21 |
 
With Microsoft Defender XDR, this finds new Run key values:
 
```kql
DeviceRegistryEvents
| where Timestamp > ago(7d)
| where ActionType == "RegistryValueSet"
| where RegistryKey has @"\CurrentVersion\Run"
| project Timestamp, DeviceName, RegistryKey, RegistryValueName,
          RegistryValueData, InitiatingProcessFileName
| order by Timestamp desc
```
 
---
 
## If You Find Something
 
1. **Record it first:** key, file, command, timestamps and hash.
2. **Isolate** the host if it looks malicious.
3. **Find the payload** and search other hosts for it.
4. **Remove both** the trigger and the payload.
5. **Rotate credentials** that were used on the host.
 
Tools such as Sysinternals **Autoruns** and **Velociraptor** help you check these locations quickly.
 