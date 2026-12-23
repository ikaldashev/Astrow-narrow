---
title: "Windows Memory Forensics with MemProcFS and Volatility 3"
description: "A practical workflow and command reference for investigating Windows memory images."
pubDate: 2026-12-23
tags: ["Forensics", "Incident-Response", "Windows"]
cover: "/Volatility-newest-png-crop.png"
toc: true
---
 
Memory shows what was running: processes, network connections, injected code and data that may never reach disk. **MemProcFS** presents an image as a browsable drive, and **Volatility 3** runs targeted plugins against it. Work on a copy of the image and record its hash first.
 
## MemProcFS
 
```powershell
MemProcFS.exe -device memory.img -pagefile0 pagefile.sys -pagefile1 swapfile.sys -forensic 1
```
 
| Option | Meaning |
|---|---|
| `-v` | Verbose console output |
| `-device` | Memory image to analyse |
| `-pagefile0`, `-pagefile1` | `pagefile.sys` and `swapfile.sys` |
| `-mount` | Drive letter (default `M:`) |
| `-forensic 0` | Forensic mode off |
| `-forensic 1` | SQLite database in memory |
| `-forensic 2` | Temporary database, deleted on exit |
| `-forensic 3` | Temporary database, kept on exit |
| `-forensic 4` | Database with a fixed name |
 
### Where to find things
 
| Artefact | Path |
|---|---|
| Memory per VAD or PTE | `M:\name\<process>\vmemd` |
| Private memory | `M:\name\<process>\heaps` |
| Process minidump | `M:\name\<process>\minidump\minidump.dmp` |
| EXEs and DLLs | `M:\name\<process>\modules\<module>\pefile.dll` |
| Drivers | `M:\name\System-4\modules\<driver>\pefile.dll` |
| Cached files | `M:\forensic\files\ROOT` |
| File list | `M:\forensic\csv\files.csv` |
| NTFS and MFT | `M:\forensic\ntfs` |
| Registry | `M:\registry` |
| Services and tasks | `M:\sys\services`, `M:\sys\tasks` |
 
Cached files can also be reached per process: `files\handles` (open file handles), `files\modules` (loaded modules listed in the PEB) and `files\vads` (file objects in the VAD tree).
 
### Detecting suspicious code
 
**FindEvil** flags process inconsistencies. YARA scanning with Elastic’s rules requires accepting their licence, and results appear in `M:\forensic\yara`.
 
```powershell
MemProcFS.exe -device memory.img -forensic 1 -license-accept-elastic-license-2-0
MemProcFS.exe -device memory.img -forensic 1 -forensic-yara-rules rules.yar
```
 
## Volatility 3
 
Install it with `pip install volatility3`, or clone the [official repository](https://github.com/volatilityfoundation/volatility3). Run `vol -h` to see the plugins in your version, because some names change between releases.
 
### System and processes
 
```powershell
vol -f memory.img windows.info                  # OS and kernel details
vol -f memory.img windows.pslist                # Active process list
vol -f memory.img windows.psscan                # Scan, including exited or hidden
vol -f memory.img windows.pstree                # Parent and child tree
vol -f memory.img windows.cmdline               # Command lines
vol -f memory.img windows.envars                # Environment variables
vol -f memory.img windows.handles --pid <PID>   # Open handles
vol -f memory.img windows.dlllist --pid <PID>   # Loaded DLLs
vol -f memory.img windows.privileges            # Token privileges
vol -f memory.img windows.getsids               # Process SIDs
vol -f memory.img windows.getservicesids        # Service SIDs
```
 
### Network and registry
 
```powershell
vol -f memory.img windows.netscan               # Scan for network objects
vol -f memory.img windows.netstat               # Walk network structures
vol -f memory.img windows.registry.hivelist     # Loaded hives
vol -f memory.img windows.registry.hivescan     # Scan for hives
vol -f memory.img windows.registry.printkey --key "Software\Microsoft\Windows\CurrentVersion\Run"
vol -f memory.img windows.registry.certificates # Certificates
```
 
### Files and dumps
 
```powershell
vol -f memory.img windows.filescan                             # File objects
vol -f memory.img -o out windows.dumpfiles --pid <PID>         # Cached files
vol -f memory.img -o out windows.memmap --pid <PID> --dump     # Process memory
```
 
### Code injection and drivers
 
```powershell
vol -f memory.img windows.malfind               # Injected code
vol -f memory.img -o out windows.malfind --dump # Save suspicious regions
vol -f memory.img windows.ldrmodules            # Unlinked DLLs
vol -f memory.img windows.ssdt                  # System call table
vol -f memory.img windows.driverscan            # Scan for drivers
vol -f memory.img windows.driverirp             # Driver IRP handlers
```
 
`ptemalfind` is a community plugin that inspects page tables to find injection that `malfind` can miss. `hollowfind` is a Volatility 2 plugin for process hollowing.
 
## A triage order
 
1. Run `windows.info`, then compare `pslist` with `psscan`.
2. Check `pstree` and `cmdline` for unusual parents and arguments.
3. Match network connections to processes.
4. Run `malfind` and `ldrmodules`. Treat hits as leads, since JIT code can cause false positives.
5. Check services, tasks and Run keys for persistence.
6. Dump suspicious items, hash them and analyse them in an isolated lab.
 