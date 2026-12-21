<p align="center">
  <img src="icon.svg" alt="Profilarr logo" width="21%" />
</p>

# Profilarr on StartOS

> Unless this document describes a difference, upstream behavior applies. See the Documentation section of [instructions.md](instructions.md) for upstream guides.

[Profilarr](https://github.com/Dictionarry-Hub/profilarr) manages quality profiles and custom formats for Radarr and Sonarr.

## Table of Contents

This reference covers the package’s runtime, persistent state and troubleshooting.

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

The upstream `ghcr.io/dictionarry-hub/profilarr` image runs as `profilarr-sub` with Tini as PID 1. The matching `ghcr.io/dictionarry-hub/profilarr-parser` image runs as `parser-sub` under its unprivileged parser account. Both use the upstream entrypoints on x86_64 and aarch64.

## Volume and Data Layout

The application mounts `config` read-write at `/config`. It contains `data/profilarr.db` (SQLite), linked database checkouts, local changes, logs and application backups. The parser has no persistent storage.

The package keeps private settings in `startos`. Each enabled local connection mounts the other service’s `public` volume read-only under `keys/<service>` in the package runtime. The web app has access only to its own configuration.

## File Models

The package mirrors the account setup state in `startos/store.json` as `adminConfigured` for the action label and reset warning. It refreshes this field from the application database at initialization and before startup. Editing the field cannot bypass setup.

Each connection action merges an enabled flag and a random loopback token into `startos/store.json`. A missing entry leaves that connection off. The action reuses the token on subsequent runs. Editing the token by hand breaks the match with the app database. Unknown fields survive a merge.

The URL action creates or merges `startos/store.json`. A valid manual edit of `primaryUrl` survives restart until the next selection. The package derives `ORIGIN` and the launcher address from this preference and the current interface addresses.

Every launch sets the web and parser ports, loopback parser address, UTC and password authentication. The package writes the current StartOS root CA to the application container and supplies it to Deno via `DENO_CERT`.

## Dependencies

Radarr and Sonarr are optional. Enabling a local connection registers a running dependency with a primary health check. Each connection follows the service’s bridge address and reads its current `public/api-key`. Manually configured connections are independent of StartOS actions.

## Network Access and Interfaces

The `ui` interface (type `ui`) serves the web app and API over HTTP on internal port 6868. The parser binds only to `127.0.0.1:5000` in the same network namespace. It has no exported interface.

The SDK follows a selected hostname across external port changes. When the choice is absent or unavailable, the package prefers an available public domain, then a local mDNS address. Without a usable origin on first launch, the web app cannot start.

Each enabled connection listens only on loopback. The local ports are 7878 for Radarr and 8989 for Sonarr. The listener authenticates the app’s token and forwards API calls to the selected service using its key. StartOS exports no additional interfaces for these connections.

## Installation and First-Run Flow

The package checks the application database before startup. On first setup it runs a temporary web server bound to loopback, calls the upstream registration endpoint and verifies the account after shutdown. Only a completed account permits normal startup. Existing accounts survive upgrades and restores. During normal startup Profilarr waits for the private parser to become healthy.

## Actions

**Set Admin Password** generates a random 32-character password while the service is stopped. It creates `admin` on a fresh install and returns the username and a masked, copyable password. Save the result immediately. The package keeps no plaintext copy. StartOS development builds can log the action result, so use those builds only for testing.

Once configured, the same action appears as **Reset Admin Password**. It asks for confirmation before replacing the password, keeps the actual username and signs out current sessions. It replaces the local bcrypt hash and deletes that account’s sessions in one transaction. The action requires exactly one local user and leaves API keys and SSO records untouched.

The connection actions require a running app with a configured account. They test the destination and use a temporary container to register a local entry. Repeating an action preserves edits to a matching entry and recreates a deleted entry. A conflicting name, address or token requires review in the app.

Switching access on or off restarts the service. Switching it off stops the local listener and retains the database entry. Reconnecting can resume existing automation. The action returns no credentials.

The helper adds the instance and initial database priorities in a single SQLite transaction. This avoids the web form’s automatic delay profile changes. The action creates no sync schedule.

**Set Primary URL** saves a replacement address when the browser origin changes. A different effective URL briefly interrupts service while Profilarr restarts. Repeating the same selection is safe and preserves accounts and linked databases.

## Tasks

A missing local account raises a critical **Set Admin Password** task. It blocks startup until the account is ready and returns if a restored database lacks the account.

An important, non-blocking task requests a primary URL when the preference is missing or the selected hostname disappears. It clears on a valid choice or when the hostname returns.

## Health Checks

The parser must return a successful HTTP response from `/health` within its 30-second grace period. Check the parser logs and the loopback listener if the web daemon remains waiting.

The web check allows 60 seconds and requests `/api/v1/health`. A persistent failure can indicate a database or repository problem. Inspect startup and database cache logs, especially after a restore. A passing check does not validate external media server credentials.

Each enabled connection checks the media manager’s system status through the local listener. A failure can indicate a stopped dependency, an unavailable bridge address or a missing or invalid API key. Check the destination’s health and rerun the action after it recovers.

## Backups and Restore

StartOS stops the service and backs up both `config` and `startos`. Restoring brings back the account, settings, URL preference and linked databases. The backup includes loopback tokens and any credentials entered manually. The `keys` mount points are excluded. Restored local connections need the corresponding services running on the restore host. Changes made to other services are outside this backup.

## Limitations and Differences

The package manages web authentication and the parser.

1. Profilarr accepts browser form submissions at one effective origin at a time.
2. The bundled parser is required for startup, even if the user only syncs profiles.
3. This package has no environment configuration for OIDC.

## Quick Reference for AI Consumers

These identifiers map StartOS resources to the running service.

```yaml
package_id: profilarr
image: ghcr.io/dictionarry-hub/profilarr
parser_image: ghcr.io/dictionarry-hub/profilarr-parser
architectures: [x86_64, aarch64]
subcontainers: [profilarr-sub, parser-sub]
volumes:
  config: /config
  startos: null # package only
  keys: null # read-only dependency mounts in the package runtime
file_models: [startos/store.json]
startos_managed_env_vars:
  [PORT, TZ, AUTH, ORIGIN, PARSER_HOST, PARSER_PORT, DENO_CERT, ASPNETCORE_URLS]
dependencies: [radarr, sonarr]
interfaces:
  ui: { type: ui, port: 6868 }
actions: [set-admin-password, set-primary-url, connect-radarr, connect-sonarr]
tasks:
  [
    { action: set-admin-password, severity: critical },
    { action: set-primary-url, severity: important },
  ]
health_checks: [parser, profilarr, radarr, sonarr]
```
