# Security policy

## Supported versions

Only the latest state of the `main` branch receives security fixes.

## Reporting a vulnerability

Please do **not** open a public issue. Use **Security → Report a vulnerability** in this
repository instead; the report is only visible to the maintainer.

Helpful details:

- affected version or commit
- steps to reproduce, ideally with a minimal example
- impact, and whether signing in or a certain permission is required

Never include real passwords, API keys, your `SETTINGS_ENCRYPTION_KEY` or a production backup.

This is a spare-time project, so there is no guaranteed response time.

## Running CertWatch securely

- Keep `SETTINGS_ENCRYPTION_KEY` secret and store a copy outside the server.
- Use HTTPS as soon as the application is reachable from outside a trusted network.
- Rebuild the image about once a month, and immediately after critical vulnerabilities, so that
  updates of Node.js and Debian are included. The commands are in [DEPLOYMENT.md](DEPLOYMENT.md).
- CertWatch has no built-in second factor. For access from the internet, consider a VPN or an
  upstream login with multi-factor authentication.
