---
title: "NemesIIS (CVE-2026-142748): How the IIS RCE Works and How to Hunt It"
description: "Pre-auth RCE in ASP.NET on .NET Framework: root cause, exploitation timeline, IOCs, hunting queries and response steps."
pubDate: 2026-12-23
cover: "/what-is-nemesiis-cve-2026-142748-thumbnail.png"
tags: ["IIS", "Threat Hunting", "Incident-Response"]
---

# NemesIIS (CVE-2026-142748): How the IIS RCE Works and How to Hunt It

*Current as of December 23, 2026. Most vendor indicators date from December 9–15.*

![Huntress NemesIIS header graphic](https://images.huntress.com/asset/file/266936e4b61b4dd6821599adf741b9db)
*Image: [Huntress](https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet)*

## TL;DR

- **What:** unauthenticated remote code execution through one crafted HTTP request, CVSS 9.8.
- **Affected:** ASP.NET on .NET Framework 3.5–4.8.1 under IIS. .NET Core and .NET 5+ are not affected.
- **Status:** exploited in the wild, in CISA KEV since December 9, and later flagged as used in ransomware campaigns. Microsoft reports a self-propagating worm (December 15).
- **Do now:** install the December 8 .NET Framework update, **reboot**, hunt back to December 8, and rotate machine keys if there is any sign of exploitation.

## Timeline (2026)

| Date | Event |
|---|---|
| Dec 2 | Searchlight Cyber and OpenAI report the flaw to Microsoft |
| Dec 8 | Microsoft ships the fix; VulnCheck publishes root cause and a basic PoC |
| Dec 9 | Mass exploitation; CISA adds the CVE to KEV; NCSC confirms exploitation |
| Dec 10 | Huntress counts 3,247 impacted servers; out-of-band fix for a separate IIS flaw (CVE-2026-105519) |
| Dec 11 | CISA marks it as used in ransomware; Microsoft reports ARTEX agentic tooling in many attacks |
| Dec 12 | Huntress reports ransomware on a limited number of Server 2012 R2 hosts |
| Dec 15 | Huntress counts 3,722+ servers; Microsoft reports a self-propagating worm |

## Root cause

ASP.NET compiles a page on first request and writes the page path into the generated source. In the VB.NET code generator, that path sits inside an `#ExternalSource` directive without adequate escaping. VB treats Unicode quotation marks as string delimiters and U+2028 as a line break, so attacker-controlled path text can become code.

Two things get the request through:

1. A path longer than 259 characters skips the framework's suspicious-path check (legacy path handling).
2. A compressed `.aspx` file under `WinSxS` (`aspnet_webadmin`) has no language declaration, so it compiles as VB.NET. Attackers can also target an existing application page.

The code runs inside `w3wp.exe` as the application pool identity. Because the flaw is in the platform, Exchange, SharePoint, WSUS, RD Web Access and third-party ASP.NET apps can all be exposed.

![CVE-2026-142748 and CVE-2026-105519 attack chain overview](https://www.microsoft.com/en-us/security/blog/wp-content/uploads/2026/12/image-20.webp)
*Attack chain overview. Image: [Microsoft Security Blog](https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/)*

## Affected versions and fixed builds

| .NET Framework | Fixed build |
|---|---|
| 3.5 | 2.0.50727.8990, .9077 or .9192 (depends on Windows version) |
| 4.6.2 – 4.7.2 | 4.7.4152.0 |
| 4.8 | 4.8.4813.0 |
| 4.8.1 | 4.8.9366.0 (4.8.10011.0 on Windows 11 26H2) |

Windows Server 2012 and 2012 R2 are reported vulnerable but are not listed in Microsoft's advisory. Isolate or retire them.

## What attackers do

Huntress saw three request shapes: a marker check with `whoami.exe` / `HOSTNAME.EXE` started directly by `w3wp.exe`; a POST that writes output to `C:\Windows\TEMP\o_xxxxxx.txt` followed by a GET that reads it back; and a single-request `echo NEMESIIS-RCE:<token> & whoami`.

![Process tree of a NemesIIS incident](https://images.huntress.com/asset/file/c028ac8ac78b46f9a1064cf6440386a4)
*Process tree from an incident. Image: Huntress*

![Commands observed after exploitation, grouped by intent](https://images.huntress.com/asset/file/ce0637581e914eb88d445f2257acebff)
*Post-exploitation commands by intent. Image: Huntress*

Follow-on activity includes:

- **Web shells:** `_vti_<6hex>.aspx` in `aspnet_client`, `system_web`, `Config`, `App_Start`.
- **Privilege escalation:** GodPotato, often saved as `C:\Windows\Temp\gp.exe`.
- **Miners:** XMRig variants (`nm-helper.exe`, `netsvc.exe`), with Defender exclusions.
- **Secrets theft:** machine keys, connection strings, cloud credentials; on Exchange, the Auth Certificate.
- **Persistence:** `MicrosoftEdgeUpdateTask<4hex>`, `%TEMP%\EdgeComponentStaging\`.
- **Ransomware:** Mallox and Weaxor reported; Huntress also saw a `.sorry` encryptor run through MSBuild scheduled tasks.
- **Worm ("NemesIIS Autohunt"):** loaders such as `iis.exe` or `iisadmin.exe`, SYSTEM tasks `WinDefUpd` and `WinDefUpdBoot`, reporting to `x.trustx[.]cc/iispost.php` with user agent `autohunt/1.0`.

![Batch script fetching a miner and adding a Defender exclusion](https://images.huntress.com/asset/file/d4c5ee288c36472794981f41936e0217)
*Miner deployment script. Image: Huntress*

![NemesIIS vulnerability checks on a honeypot](https://images.huntress.com/asset/file/5214377237be4781a5b8a20ca57aee8c)
*Scanner checks hitting a honeypot. Image: Huntress*

## Lab observations: what IIS logs show

A tester ran a public PoC against an isolated IIS lab and reported these artifacts:

- `/(X(A))/` cookieless URL manipulation
- `HttpContext.Current.Response` and `Shared+Sub+New` in the URI
- `X-Nemesiis` verification marker
- `Windows/WinSxS/`, `aspnet_webadmin`, `default.aspx`
- Repeated traversal with both forward and backward slashes

Wazuh raised only the generic rule **31104** (common web attack, level 6), and IIS telemetry alone could not confirm execution. Match the URI patterns **regardless of status code**, then correlate with `w3wp.exe` child processes.

**Status codes mislead.** Huntress saw exploit requests return 200, 404 and 500. A 404 does not show that a server is patched.

![Public PoC request returning 400 in a test](https://images.huntress.com/asset/file/9760dd80e9b14953815d65bd6ae11ed2)
*A failed PoC attempt (HTTP 400). Image: Huntress*

## Hunting queries

Adapted from the [NemesIIS IOC page](https://anomee.github.io/NemesIIS_IOCs_Dump/) with a few fixes. **They have not been run against a live tenant**; test and tune them first. Normal ASP.NET compilation also starts `vbc.exe`, so do not alert on it alone.

### Sigma

```yaml
title: NemesIIS - IIS Worker Spawning Discovery Tools or Markers
id: 3f6c2a91-8d4e-4b57-9a1c-5e27d0b8c4f6
status: experimental
description: w3wp.exe launching discovery tools or NemesIIS markers (CVE-2026-142748)
logsource:
  category: process_creation
  product: windows
detection:
  parent:
    ParentImage|endswith: '\w3wp.exe'
  tools:
    Image|endswith:
      - '\whoami.exe'
      - '\hostname.exe'
      - '\ipconfig.exe'
      - '\tasklist.exe'
      - '\netstat.exe'
      - '\net.exe'
      - '\net1.exe'
      - '\route.exe'
      - '\certutil.exe'
  markers:
    CommandLine|contains:
      - 'NEMESIIS'
      - '__NEM_'
      - '\Windows\TEMP\o_'
  condition: parent and (tools or markers)
falsepositives:
  - Applications that legitimately shell out from IIS
level: high
tags:
  - attack.initial-access
  - attack.t1190
```

Huntress also publishes a [Windows 4663 Sigma pack](https://gist.github.com/4ndr3w6/f145c029cba3dadc64c6caeb9c4357f1), [YARA rules](https://gist.github.com/4ndr3w6/d9fbb54f63a38c32ba7817ac47c531b8) and [machine-key Sigma rules](https://gist.github.com/4ndr3w6/9ac8b0249887553f91ec4e781089bb69). The 4663 rule needs a ReadData SACL on the `WinSxS` `default.aspx` files and is one of the strongest host signals.

![Security event 4663 canary showing w3wp.exe reading the WinSxS file](https://images.huntress.com/asset/file/5709f35c4385410d8a69c5c5a54fc00c)
*Event 4663 from a benign canary test. Image: Huntress*

### IIS logs (PowerShell)

```powershell
Get-ChildItem C:\inetpub\logs\LogFiles -Recurse -Filter *.log |
  Select-String -Pattern 'aspnet_webadmin_b03f5f7f11d50a3a',
    '(/\.\.\.){7,8}/Windows/WinSxS', '/o_[a-z0-9]{6}\.txt',
    '%E2%80%9D|%E2%80%9C|%E2%80%A8|%EF%BC%82',
    'Shared\+Sub\+New', 'X-Nemesiis' |
  Select-Object Path, LineNumber,
    @{n='Line';e={$_.Line.Substring(0,[Math]::Min(300,$_.Line.Length))}}
```

Check `C:\Windows\System32\LogFiles\HTTPERR` too, and any non-default IIS log folder.

### Files, tasks and exclusions (PowerShell)

```powershell
Get-ChildItem C:\inetpub, C:\Windows\Temp -Recurse -Force -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match '^_vti_[0-9a-f]{6}\.aspx$|^o_[a-z0-9]{6}\.txt$|^KB\d+\.tmp$|^gp\.exe$|^nm-helper\.exe$' } |
  Select-Object FullName, CreationTime, LastWriteTime

Get-ScheduledTask |
  Where-Object TaskName -match '^MicrosoftEdgeUpdateTask[0-9a-f]{4}$|^WinDefUpd(Boot)?$' |
  Select-Object TaskName, TaskPath, State

(Get-MpPreference).ExclusionPath
```

### Cortex XDR / XSIAM (XQL)

```text
config case_sensitive = false
| dataset = xdr_data
| filter event_type = ENUM.PROCESS and event_sub_type = ENUM.PROCESS_START
| filter actor_process_image_name = "w3wp.exe" and action_process_image_name in ("whoami.exe","hostname.exe","ipconfig.exe","tasklist.exe","netstat.exe","net.exe","net1.exe","route.exe","certutil.exe","cmd.exe","powershell.exe","pwsh.exe","vbc.exe")
| fields _time, agent_hostname, actor_effective_username, action_process_image_name, action_process_image_command_line
| sort desc _time
```

```text
config case_sensitive = false
| dataset = xdr_data
| filter event_type = ENUM.PROCESS and event_sub_type = ENUM.PROCESS_START
| filter action_process_image_command_line ~= "(?i)NEMESIIS|__NEM_|o_[a-z0-9]{6}\.txt|(nmx|nem)_[0-9a-f]{8}\.txt|machineKey|validationKey|decryptionKey|AutoGenKey|finalnimagent|MicrosoftEdgeUpdateTask|WinDefUpd"
| fields _time, agent_hostname, actor_process_image_name, action_process_image_name, action_process_image_command_line
```

```text
dataset = xdr_data
| filter action_remote_ip in ("129.226.91.205", "149.104.111.71", "194.36.178.241", "38.102.85.181", "45.39.198.18", "45.86.68.64", "104.243.43.115", "132.243.175.158", "134.255.225.217", "149.56.17.168", "180.71.194.241", "193.239.166.54", "38.242.137.130", "59.96.60.100", "198.211.104.54", "103.169.206.73", "177.104.169.18")
| fields _time, agent_hostname, actor_process_image_name, action_remote_ip, action_remote_port
```

### Elastic (EQL)

```eql
process where event.type == "start" and process.parent.name : "w3wp.exe" and
  process.name : ("whoami.exe","hostname.exe","ipconfig.exe","tasklist.exe","netstat.exe",
                  "net.exe","net1.exe","route.exe","certutil.exe","vbc.exe","powershell.exe")
```

```eql
process where event.type == "start" and
  process.command_line : ("*NEMESIIS*", "*__NEM_*", "*nmx_*.txt*", "*nem_*.txt*",
                          "*echo RCE:&set /a*", """*\Windows\TEMP\o_*.txt*""")
```

```eql
file where event.type == "creation" and
  (file.name : ("_vti_??????.aspx", "iis2.exe", "nms_stage.exe") or
   file.path : ("""*\Windows\TEMP\o_??????.txt""", """*\EdgeComponentStaging\*""",
                """*\ProgramData\netsvc\*"""))
```

```eql
network where destination.ip in ("129.226.91.205", "149.104.111.71", "194.36.178.241", "38.102.85.181", "45.39.198.18", "45.86.68.64", "104.243.43.115", "132.243.175.158", "134.255.225.217", "149.56.17.168", "180.71.194.241", "193.239.166.54", "38.242.137.130", "59.96.60.100", "198.211.104.54", "103.169.206.73", "177.104.169.18")
```

### Microsoft Defender XDR / Sentinel (KQL)

Vulnerable devices:

```kusto
DeviceTvmSoftwareVulnerabilities
| where CveId in~ ("CVE-2026-142748", "CVE-2026-105519")
| project DeviceName, OSPlatform, CveId, SoftwareName, SoftwareVersion, RecommendedSecurityUpdate
```

IIS worker recon and markers:

```kusto
DeviceProcessEvents
| where Timestamp > ago(21d) and InitiatingProcessFileName =~ "w3wp.exe"
| where FileName in~ ("whoami.exe","hostname.exe","ipconfig.exe","tasklist.exe","netstat.exe","net.exe","net1.exe","route.exe","certutil.exe")
    or ProcessCommandLine matches regex @"(?i)NEMESIIS|__NEM_|\\Windows\\TEMP\\o_[a-z0-9]{6}\.txt|(nmx|nem)_[0-9a-f]{8}\.txt|echo RCE:&set /a"
| project Timestamp, DeviceName, AccountName, FileName, ProcessCommandLine
```

IIS logs in Sentinel:

```kusto
W3CIISLog
| where TimeGenerated > ago(21d)
| extend u = url_decode(strcat(csUriStem, " ", csUriQuery))
| where u matches regex @"(/\.\.\.){7,8}/Windows/WinSxS/[^/]*aspnet_webadmin_b03f5f7f11d50a3a"
    or u contains "”,1)" or u contains "Shared+Sub+New"
    or u matches regex @"/o_[a-z0-9]{6}\.txt"
| project TimeGenerated, Computer, cIP, csMethod, csUriStem, scStatus
```

Worm infrastructure and network IOCs:

```kusto
DeviceNetworkEvents
| where Timestamp > ago(21d)
| where RemoteIP in ("129.226.91.205", "149.104.111.71", "194.36.178.241", "38.102.85.181", "45.39.198.18", "45.86.68.64", "104.243.43.115", "132.243.175.158", "134.255.225.217", "149.56.17.168", "180.71.194.241", "193.239.166.54", "38.242.137.130", "59.96.60.100", "198.211.104.54", "103.169.206.73", "177.104.169.18")
    or RemoteUrl has_any ("i.jiancai008.com","i.zhzy999.net","x.trustx.cc","i.vietnam852.com")
| project Timestamp, DeviceName, InitiatingProcessFileName, RemoteIP, RemoteUrl
```

![Host process chain: w3wp.exe compiling, loading and spawning recon](https://www.microsoft.com/en-us/security/blog/wp-content/uploads/2026/12/image-22.webp)
*Compile, load, spawn. Image: Microsoft Security Blog*

### CrowdStrike Falcon (LogScale)

```text
#event_simpleName=ProcessRollup2 event_platform=Win ParentBaseFileName=w3wp.exe
| in(FileName, values=["whoami.exe","hostname.exe","ipconfig.exe","tasklist.exe","netstat.exe","net.exe","net1.exe","route.exe","certutil.exe","powershell.exe","cmd.exe"], ignoreCase=true)
| groupBy([ComputerName, FileName, CommandLine], function=count())
```

```text
#event_simpleName=ProcessRollup2 event_platform=Win
| CommandLine=/NEMESIIS|__NEM_|\\Windows\\TEMP\\o_[a-z0-9]{6}\.txt|(nmx|nem)_[0-9a-f]{8}\.txt|echo RCE:&set \/a|set \/a \d{8}-1/i
| table([@timestamp, ComputerName, ParentBaseFileName, FileName, CommandLine])
```

```text
#event_simpleName=ProcessRollup2 ParentBaseFileName=w3wp.exe FileName=vbc.exe
| bucket(span=10s, field=ComputerName, function=count())
| _count>=2
```

```text
#event_simpleName=DnsRequest
| DomainName=/(kaquanhao\.oss-cn-hongkong\.aliyuncs\.com|45-39-198-18\.sslip\.io|f1push-eino\.workers\.dev|jiancai008\.com|zhzy999\.net|trustx\.cc|vietnam852\.com)/i
| groupBy([ComputerName, ContextBaseFileName, DomainName], function=count())
```

## Indicators of compromise

Values are defanged. Addresses rotate quickly, so behavior-based hunting will age better. The full list, including scanner IPs, is on the [IOC page](https://anomee.github.io/NemesIIS_IOCs_Dump/#ioc).

> **Before blocklisting:** check every entry. Huntress's CSV includes `watchtowr[.]com`, a security vendor's domain, which is left out here. Shared cloud hosting can also cause false positives.

### Network (Huntress)

**Domains:** `c05.45-39-198-18.sslip[.]io`, `kaquanhao.oss-cn-hongkong.aliyuncs[.]com`, `td-pool-01.f1push-eino.workers[.]dev`

**IP addresses and ports:** `129.226.91[.]205`, `149.104.111[.]71`, `194.36.178[.]241`, `38.102.85[.]181`, `45.39.198[.]18`, `45.86.68[.]64`, `104.243.43.115:443`, `129.226.91[.]205:8081`, `132.243.175[.]158:8008`, `134.255.225[.]217:8082`, `149.56.17[.]168:8384`, `180.71.194[.]241:4999`, `180.71.194[.]241:5999`, `193.239.166[.]54:81`, `38.242.137[.]130:7000`, `59.96.60[.]100:6767`

### SHA-256 (Huntress)

| Hash | Context |
|---|---|
| `0d3f761873a729132988c52770e8aa379724e582bf37fc917c07e05bed1a7fa3` | Not labelled in CSV |
| `1a7e72ba208a6bf250530ff5b7796fda7aa23fb7db9ddcde0f894675b48529c0` | recovery-stage.ps1 |
| `1e2d3265e4b6eb47f79a5b0aa7c81e809aece78f302b328054dce44be4e11e96` | Administrator_svc.ps1 |
| `29034afdc04c9ba19b0c14c4f62ac3adecebd161366f4dcb511f170b47bc4faa` | Not labelled in CSV |
| `30f1d6969e87afd2412be26dcd1bf2327345a76f718c40bddd5691f6123d28a2` | Not labelled in CSV |
| `3759c83512fb5e5012177285393a5ddcc3b221ca426373da997d5dd7dc029adb` | batch script f |
| `5ca0e85ccae777ee3e0ffcf3588bc7fe03229753f4e9e49331426ef7a28c1257` | hosted on kaquanhao.oss-cn-hongkong.aliyuncs.com |
| `65fd3e98119cdbbc9d47e6c521e35f3f382fadad31a3053bc019bdbf57ad687a` | nms_stage.exe |
| `7ae476e5512cfc5a1b8e43047ffd4e9d04b0e5d4ba80db5e1c0f3c99f655ebfe` | Not labelled in CSV |
| `802d0178d4577b71094561bf590cb682c0fb4fcb8d5797e6ad4c2ade4f23edb9` | 1.ps1 from 45.86.68[.]64 |
| `904f2ba6d5a4d7d1987170f87d21b6d8c2cb32dc17bb2a3576e168ea2fd6dbb9` | EfsRuntime.cs.gz |
| `90a17fd47fe1042cd86ae32fba8d9a5ccdef6162578d9c384fe534112700fb64` | Invoke-ConPtyShell.ps1 from github/antonioCoco |
| `92e0ef107b8f1091b57d552075417d246cb2ece5abef48c85da58d63c4bb7bbd` | x script (downloads nw.exe) |
| `99d8cac47b4375cc521d625fdbb3ef80dd735fb0b698c79b5d43dac1fb974820` | ancient aspx webshell |
| `9a8e9d587b570d4074f1c8317b163aa8d0c566efd88f294d9d85bc7776352a28` | godpotato-net4.exe |
| `9b37d451a5ff56a337a5398713326e98b07f70c672e3a1fd642dfc68a016d97b` | agent-windows-stable Rust miner dropper |
| `a07b4c8cb8c9703ea2a93e02f8e37c18b2c1ded8a01c35061abc8aafd6749636` | Not labelled in CSV |
| `a50d9954c0a50e5804065a8165b18571048160200249766bfa2f75d03c8cb6d0` | svchost malware |
| `f004643fe2538eae4051661e0a567498d46c81c934bf0e0a8ea2ed454e39cc41` | nw.exe |

### Worm (Microsoft, December 15)

| Indicator | Role |
|---|---|
| `3915ffe2f8f9bf922b3c2932bc36567d3502eb3d4ea39c6227ebb178715e5647` | Loader |
| `9a58148e4e1c76300bfb963558d0c8a66bee0a7f8a724ec91b6b3b05c0081b83` | Loader |
| `02c28d2dc4913434607a15947b93dc7c6185f7009f190bac8fc648e2d681fd41` | Worm |
| `31ded54b265bfca16fcf092de87066e39c57c492a80ad967b5d4cc21998c7ac3` | Worm |
| `i.jiancai008[.]com`, `i.zhzy999[.]net`, `x.trustx[.]cc`, `i.vietnam852[.]com` | Downloads and reporting |
| `site.jiancai008[.]com` | Loader check-in |
| `103.169.206[.]73`, `177.104.169[.]18` | Hosting and reporting IPs |
| `198.211.104[.]54` | Ransomware beacon (Huntress) |

## Response checklist

1. **Patch and reboot.** Restarting IIS is not enough. Also install the December 10 out-of-band update (CVE-2026-105519) and check the December cumulative update for iis2bleed (CVE-2026-145705).
2. **Isolate suspected hosts** and preserve IIS logs, `o_*.txt` files and `Temporary ASP.NET Files` before cleanup.
3. **Hunt back to December 8**, on patched servers too.
4. **Rotate ASP.NET machine keys** after containment and patching, identically across a web farm. Then rotate other secrets the app pool could read.
5. **Rebuild** from a known-good source if anything beyond basic discovery ran.

**Can't patch yet?** Restrict access, remove ASP.NET where unused, apply your WAF's CVE rules and, for .NET 4.x apps, turn off legacy path handling after testing. These reduce exposure but do not fix the flaw.

## MITRE ATT&CK

| Technique | Use |
|---|---|
| T1190 | Exploit public-facing application |
| T1059.005 / .001 / .003 | VB.NET, PowerShell, cmd execution |
| T1505.003 | Web shell |
| T1033, T1082, T1049, T1087 | Discovery |
| T1105 | Tool transfer (certutil, curl) |
| T1552.004 | Private key theft |

## Community tools

These were shared by community members and have not been reviewed here: the [OWASP Access Log Parser](https://github.com/OWASP/www-project-access-log-parser/tree/master) rules, a [quick-wins write-up for triaging IIS servers](https://www.randomsecurityblog.com/2026/12/quick-wins-after-iis-vulnerability.html), and the [Judge-Jury-and-Executable](https://github.com/AdamWhiteHat/Judge-Jury-and-Executable) forensic scanner for live systems or disk images.

## Sources

- [NemesIIS IOCs and hunting queries](https://anomee.github.io/NemesIIS_IOCs_Dump/#src) (links to further vendor reports)
- [Huntress analysis](https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet) and [IOC CSV](https://github.com/huntresslabs/threat-intel/blob/main/2026/2026-12/20261210_IoC_NemesIIS.csv)
- [Microsoft Security Blog](https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/)
- [Microsoft Security Update Guide](https://msrc.microsoft.com/update-guide/vulnerability/CVE-2026-142748)
- [VulnCheck root-cause analysis](https://www.vulncheck.com/blog/cve-2026-142748-nemesiis)
- [watchTowr FAQ](https://watchtowr.com/intelligence/nemesiis-microsoft-iis-cve-2026-142748-faq/)
- [Qualys remediation guide](https://blog.qualys.com/vulnerabilities-threat-research/2026/12/09/nemesiis-cve-2026-142748-find-and-fix-exploited-asp-net-servers-now)
- Recorded Future Insikt Group, TTP Instance on CVE-2026-142748 (December 9)