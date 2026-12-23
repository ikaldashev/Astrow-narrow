---
title: "Blocking Legacy Authentication with Entra Conditional Access"
description: "A step-by-step guide to finding, testing and blocking legacy authentication in Microsoft Entra ID without locking anyone out."
pubDate: 2026-12-22
cover: "/Block-Legacy-Authentication.webp"
tags: ["Azure", "Identity", "Security"]
---

You can enforce MFA everywhere and still leave a side door open. Legacy protocols such as POP, IMAP and SMTP AUTH with basic authentication **cannot prompt for a second factor**, which makes them a favourite target for password spray and credential stuffing attacks.

This guide covers the full rollout: find who still uses legacy authentication, test a policy in report-only mode, enforce it and verify the result.

---

## Prerequisites

- **Licensing:** Microsoft Entra ID P1 or higher. Without it, use Security Defaults, which also block legacy authentication.
- **Role:** Conditional Access Administrator or higher.
- **Security Defaults:** Must be disabled before you enforce Conditional Access policies. Have your MFA policies ready first.
- **Logs:** For the KQL queries, send Entra sign-in logs to a Log Analytics workspace.

---

## Step 1: Prepare a Break-Glass Exclusion

Before creating any blocking policy, protect your way back in.

1. Create at least two cloud-only emergency access accounts.
2. Add them to a group, for example `CA-Exclude-BreakGlass`.
3. Protect them with phishing-resistant MFA, such as FIDO2 keys.
4. Create an alert for every sign-in by these accounts.

---

## Step 2: Find Legacy Authentication Usage

### In the portal

1. Open the **Microsoft Entra admin center**.
2. Go to the **Sign-in logs**.
3. Add the **Client app** filter and select all legacy authentication clients.
4. Check both **interactive** and **non-interactive** sign-ins.

### With KQL

```kql
union isfuzzy=true SigninLogs, AADNonInteractiveUserSignInLogs
| where TimeGenerated > ago(30d)
| where ClientAppUsed !in ("Browser", "Mobile Apps and Desktop clients", "")
| summarize Attempts = count(),
            Successful = countif(tostring(ResultType) == "0"),
            LastSeen = max(TimeGenerated)
    by UserPrincipalName, ClientAppUsed, AppDisplayName
| order by Successful desc, Attempts desc
```

Rows with successful sign-ins are real dependencies. Many failed attempts and no successful ones usually point to attack noise.

### Fix the usual suspects

| Source                      | What to do                                                  |
| --------------------------- | ----------------------------------------------------------- |
| Old Office clients          | Upgrade to a version with modern authentication             |
| Native mail apps on phones  | Remove and re-add the account, or move to Outlook           |
| Scripts and service accounts | Move to managed identities or app registrations             |
| Printers and scanners       | Change the mail sending method so it does not need SMTP AUTH with a password |

---

## Step 3: Create the Policy in Report-Only Mode

1. Go to **Conditional Access** > **Policies** > **New policy**.
2. Name it `CA-Block-LegacyAuth`.
3. Configure:

| Setting              | Value                                                |
| -------------------- | ---------------------------------------------------- |
| **Users: Include**   | All users                                            |
| **Users: Exclude**   | `CA-Exclude-BreakGlass`                              |
| **Target resources** | All resources                                        |
| **Client apps**      | Exchange ActiveSync clients and Other clients only   |
| **Grant**            | Block access                                         |
| **Enable policy**    | Report-only                                          |

4. Click **Create**.

### Or with Microsoft Graph PowerShell

Use this **instead of** the portal steps, not in addition to them.

```powershell
Connect-MgGraph -Scopes "Policy.Read.All", "Policy.ReadWrite.ConditionalAccess"

$policy = @{
    displayName = "CA-Block-LegacyAuth"
    state       = "enabledForReportingButNotEnforced"
    conditions  = @{
        users          = @{
            includeUsers  = @("All")
            excludeGroups = @("<break-glass-group-object-id>")
        }
        applications   = @{ includeApplications = @("All") }
        clientAppTypes = @("exchangeActiveSync", "other")
    }
    grantControls = @{
        operator        = "OR"
        builtInControls = @("block")
    }
}

New-MgIdentityConditionalAccessPolicy -BodyParameter $policy
```

---

## Step 4: Review the Impact

Leave the policy in report-only mode for at least one or two weeks. Include month-end jobs if you have them.

```kql
union isfuzzy=true SigninLogs, AADNonInteractiveUserSignInLogs
| where TimeGenerated > ago(14d)
| extend Policies = todynamic(tostring(ConditionalAccessPolicies))
| mv-expand Policy = Policies
| where tostring(Policy.displayName) == "CA-Block-LegacyAuth"
| where tostring(Policy.result) == "reportOnlyFailure"
| summarize WouldBlock = count() by UserPrincipalName, ClientAppUsed, AppDisplayName
| order by WouldBlock desc
```

Every row is a sign-in that **would have been blocked**. Fix it, or add a temporary, documented exclusion with an owner and an end date.

---

## Step 5: Enforce the Policy

1. Tell your users and helpdesk the change date.
2. Open `CA-Block-LegacyAuth`.
3. Change **Enable policy** to **On**.
4. Click **Save**.

To roll back, set the policy to **Report-only** again.

---

## Step 6: Verify and Monitor

```kql
union isfuzzy=true SigninLogs, AADNonInteractiveUserSignInLogs
| where TimeGenerated > ago(7d)
| where ClientAppUsed !in ("Browser", "Mobile Apps and Desktop clients", "")
| where tostring(ResultType) == "53003"
| summarize Blocked = count() by UserPrincipalName, ClientAppUsed, IPAddress
| order by Blocked desc
```

Result code `53003` means Conditional Access blocked the sign-in. A block happens **after** the password is accepted, so an unexpected entry here can mean the password is already known to an attacker. Investigate it and reset the password.

---

## Summary

Blocking legacy authentication is one of the simplest ways to make your MFA actually count. Protect your emergency accounts, measure before you block, run in report-only mode, then enforce and keep watching the logs.