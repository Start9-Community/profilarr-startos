# Profilarr

## Documentation

- [Profilarr guide](https://github.com/Dictionarry-Hub/profilarr/blob/develop/README.md) — configuration databases, testing and sync
- [Authentication](https://github.com/Dictionarry-Hub/profilarr/blob/develop/docs/backend/security.md) — accounts, API keys and browser security

## Getting set up

If you want to hide your server’s address from GitHub, route outbound traffic through a tunnel before running **Set Admin Password**. It contacts GitHub for the Dictionarry database and announcements.

1. In StartOS, run **Set Admin Password**. Save the username `admin` and the generated password in your password manager. Run **Set Primary URL** and choose the HTTPS address you will use in your browser. Start Profilarr and sign in through **Web Interface** at that address.
2. Open **Databases** and check that Dictionarry is listed. If the automatic connection failed, link it manually or choose another database you trust.
3. Review the quality profiles and custom formats. Test a sample release title to see how it scores.
4. For services on this server, start Radarr or Sonarr and run **Connect Radarr** or **Connect Sonarr** from Profilarr’s **Actions** in StartOS. Leave **Enable local connection** on. Wait for Profilarr to restart after each change. Review the instance marked **(StartOS)**. Connecting alone does not start a sync.
5. Back up the destination app before syncing. Review which settings Profilarr will change, then sync one profile and check the result before scheduling further changes.

For a service on another server, add it manually in Profilarr with a reachable address and its credentials. Radarr and Sonarr show their API keys under **Settings → General → Security**.

To disconnect a local service, pause any automation that uses it. Run the same action with **Enable local connection** off. This blocks access through that connection and keeps your settings. Turn it back on to reconnect. Leave the address and key of managed entries unchanged.

## Account recovery

If you already have an account, keep using your existing login. To replace a forgotten password, stop the service in StartOS and run **Reset Admin Password** under **Actions**. Save the new password, then start the service and sign in with the same username. This signs out existing sessions and keeps your connections.

## Limitations

Use the same scheme, hostname and port you selected in **Set Primary URL**. If sign-in or saving a form fails with an origin mismatch, check the address in the browser. Run the action again to switch addresses, then reopen Profilarr after it restarts.
