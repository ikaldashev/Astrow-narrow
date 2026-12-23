---
title: "Deploying NGINX Proxy Manager With Appsec agent with Checkpoint signatures"
description: ""
pubDate: 2026-07-05
cover: "/npm.png"
tags: ["Linux", "open-source" , "Docker"]
toc: "side"
math: true
mermaid: true
gallery: true
lightbox: true
---

<style>
  /* Intercept the theme's cover container or image and shrink it */
  img[src*="npm.png"],
  .cover-image, 
  .hero-image,
  [class*="cover"] img {
    max-width: 360px !important;
    max-height: 200px !important;
    width: auto !important;
    height: auto !important;
    object-fit: contain !important;
    margin: 1.5rem auto !important;
    display: block !important;
    border-radius: 8px !important;
  }
</style>



## Deploy With Docker-Compose

### Prerequisites


* Linux Docker Host with root permission
* Docker-Compose tool installed
* Sign-Up and Login to [Portal](https://my.openappsec.io)
* Agent profile created for open-appsec Docker deployment in SaaS tenant. Follow the instructions available here [link](https://docs.openappsec.io/getting-started/using-the-web-ui-saas/create-a-profile)

### How to Deploy / Update the Advanced Machine Learning Model

1. Create a folder for your new open-appsec deployment and switch to that folder, e.g.

```bash
mkdir open-appsec-deployment
cd ./open-appsec-deployment
```


An `Advanced Model` can be downloaded from open-appsec `portal`. 
This is more accurate and recommended for Production use.

Download the advanced machine learning model by going to:
User Menu -> Download Advanced ML Model.

2. Copy the tgz file into the folder. 
3. Map this .tgz file into the appsec container to "/advanced-model/open-appsec-advanced-model.tgz" file inside the container.

```bash
version: '3.3'
# docker compose for npm open-appsec integration

services:
  appsec-npm:
    container_name: npm-attachment
    image: 'ghcr.io/openappsec/nginx-proxy-manager-attachment:latest'
    ipc: host
    restart: unless-stopped
    ports:
      - '80:80' # Public HTTP Port
      - '443:443' # Public HTTPS Port
      - '81:81' # Admin Web Port
    volumes:
      - ./data:/data
      - ./letsencrypt:/etc/letsencrypt
      - ./appsec-logs:/ext/appsec-logs
      - ./appsec-localconfig:/ext/appsec

  appsec-agent:
    container_name: appsec-agent
    image: 'ghcr.io/openappsec/agent:latest'
    network_mode: service:appsec-npm
    ipc: host
    restart: unless-stopped
    environment:
      # adjust with your own email below
      - user_email=user@email.com
      - nginxproxymanager=true
      - autoPolicyLoad=true
    volumes:
      - ./appsec-config:/etc/cp/conf
      - ./appsec-data:/etc/cp/data
      - ./appsec-logs:/var/log/nano_agent
      - ./appsec-localconfig:/ext/appsec
      - ./open-appsec-advanced-model/open-appsec-advanced-model.tgz:/advanced-model/open-appsec-advanced-model.tgz:rw
    command: /cp-nano-agent --standalone
```

4. Validate the use of the Advanced Model

```bash
open-appsec-ctl --status 
```
![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252FSA2OfAu6rtFgJ81UJ2g7%252Fimage.png%3Falt%3Dmedia%26token%3D545b681b-4abe-46ea-8062-1f79a40628fe&width=768&dpr=1&quality=100&sign=92ac1cb4&sv=2)

The model being used by each agent can also be validated using the Agents tab in the web UI:

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252FWHViC7ASPAGfonLRaDeB%252Fimage.png%3Falt%3Dmedia%26token%3De5901396-2260-4ac6-ae9b-56b46e552ff3&width=768&dpr=3&quality=100&sign=f9635b1f&sv=2)


## Web Application Protection Advanced Settings

### Web Attacks Settings

Browse to Assets, edit the web application asset object you have created and click on the "Web Attacks" Tab and look at the "Web Attacks" sub-practice configuration

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252F8qicAtD2x4qwpIZe8NoP%252Fimage.png%3Falt%3Dmedia%26token%3Dffa702da-9ec6-4377-b00d-df338fdde6d6&width=768&dpr=1&quality=100&sign=82607bcb&sv=2)

### Configuration Options

Setting the Mode to As Top Level means inheriting the primary mode of the practice.
Otherwise you can override it only for this specific sub-practice to Detect/Prevent/Disable.

1. Confidence-dependent Prevent Mode

The option Activate when confidence is becomes available if practice or sub-practice are set to Prevent. The value determines the threshold in which open-appsec will block attacks and prevent them, rather than just send a log according to Log Trigger configuration.

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252FlLZymXU43MRxkcgWKO3S%252Fappsec-assets-web-attacks-activate-dependent-on-confidence.PNG%3Falt%3Dmedia%26token%3De7fcf097-9281-46bb-b406-ec6240a6b5a0&width=768&dpr=1&quality=100&sign=499f2b36&sv=2)

2. Advanced settings window

When clicking on Advanced additional advanced settings appear:

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252FU5nA4JWKA6iQDARbzPt5%252Fappsec-assets-web-attacks-advanced-settings.PNG%3Falt%3Dmedia%26token%3D7f3f53ec-5a22-4f4b-aff8-ba728bc25763&width=768&dpr=1&quality=100&sign=1f2f8aea&sv=2)

For all Size Limits - open-appsec Web Attacks engine will accept traffic that exceeds the limits if set to Detect/Learn mode (and that traffic will bypass inspection), or block traffic that exceeds the limits if set to Prevent mode.

| Advanced Setting | Meaning |
| --- | --- |
| `URL Size (Bytes)` | Determines the URL size limit for inspection |
| `Max Object Depth` | Determines the depth limit of a JSON/XML object inspected in the HTTP request. This includes embedded XML in JSON and the opposite. |
| `Body Size (Kilobytes)` | Determines the HTTP body size limit for inspection |
| `Header Size (Bytes)` | Determines the HTTP header size limit for inspection |
| `CSRF Protection` | Determines the mode for the advanced CSRF protection, which blocks CSRF attacks. *Important: This protection has a performance impact.* |
| `Error Disclosure` | Determines the mode for the advanced Error Disclosure protection, which replaces internal error codes in the response and injects a different response instead. *Important: This protection has a performance impact.* |
| `Open Redirect` | Determines the mode for the advanced Open Redirect protection, which prevents client side redirection to other domains (e.g. as used by Phishing attacks). *Important: This protection has a performance impact.* |
| `Non-Valid HTTP methods` | When set to **No** and practice is set to **Prevent**, non-valid HTTP methods are blocked.<br><br>Valid HTTP methods are:<br>GET, POST, DELETE, PATCH, PUT, CONNECT, OPTIONS, HEAD, TRACE, MKCOL, COPY, MOVE, PROPFIND, PROPPATCH, LOCK, UNLOCK, VERSION-CONTROL, REPORT, INDEX, CHECKOUT, CHECKIN, UNCHECK, MKWORKSPACE, UPDATE, LABEL, MERGE, BASELINE-CONTROL, MKACTIVITY, ORDERPATCH, ACL, SEARCH, MKREDIRECTREF, BIND, UNBIND |



3. Intrusion Prevention System (IPS)

In addition to the Contextual Machine-Learning based engine, open-appsec provides traditional signature-based protections for over 2800 web-based CVEs (Common Vulnerabilities and Exposures). One specific benefit of these signatures is the ability to see logs that indicate a specific CVE number.

Once the asset edit window opens, select the Web Attacks tab and scroll to the Intrusion Prevention sub-practice.

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252Fmg6xXcWYkjLICXOYbt3s%252Fimage.png%3Falt%3Dmedia%26token%3Ddc1a6bf9-4752-4ad5-b9a9-254ac72b5e8b&width=768&dpr=3&quality=100&sign=1f936fe3&sv=2)


Edit the settings of the Intrusion Prevention sub-practice

The settings allow:

* Changing which protections will be active according to their:

  * Performance Impact
  * Severity
  * Year of the CVE they protect against

* Changing the exact behavior upon detection of signature according to its confidence level (Prevent/Detect/Inactive, or, According to Practice when there is no unique behavior to the group of protections)

When making the first change to the default Web Application/API Best Practice's configuration such as making changes to the default configuration of the IPS engine settings, you will be prompted to change the name of the Practice to your own custom practice name

![Alternative text description](https://docs.openappsec.io/~gitbook/image?url=https%3A%2F%2F1225393248-files.gitbook.io%2F%7E%2Ffiles%2Fv0%2Fb%2Fgitbook-x-prod.appspot.com%2Fo%2Fspaces%252FNcZmX14M2KdTBrq9EOnI%252Fuploads%252FY8bCgC2zh8Zz0yciByuf%252Fappsec-assets-practice-custom-practice-message.PNG%3Falt%3Dmedia%26token%3Df53efb3f-faa9-4d08-8aa9-5802a2066c5f&width=768&dpr=1&quality=100&sign=cc7c6782&sv=2)

Make sure the Mode of the Intrusion Prevention sub-practice is as desired

Setting the Mode to As Top Level means inheriting the primary mode of the practice.

Otherwise you can override it only for this specific sub-practice to Detect/Prevent/Disable.

You can also set up a specific action per confidence level of the the protection that caught the attack. According to Practice mode means the sub-practice's mode determines the action. But you can set up Detect/Prevent/Disable specifically for that group of protections per confidence level. For example - the default configuration of the IPS sub-practice configures that Low confidence protections will be set to "Detect" mode, unrelated to the general IPS mode.

