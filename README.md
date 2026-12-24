# CertWatch

CertWatch is a self-hosted monitor for TLS certificates. It checks the certificates of your domains
on a schedule, shows how long they remain valid and sends an email before one expires.

It is meant for administrators, small teams and home labs who want to keep an eye on public and
internal certificates without a cloud service. Everything runs in one application with a SQLite
database; no external database is needed.

Built with Next.js (App Router), TypeScript, Prisma 7 and SQLite.

![Domain list with status, issuer, expiry date and remaining days](docs/images/domains.png)

**Contents:** [Features](#features) · [Setup](#setup) · [Local development](#local-development) ·
[Using CertWatch](#using-certwatch) · [Accounts and permissions](#accounts-and-permissions) ·
[Security](#security) · [License](#license)

## Features

- Real TLS checks with issuer, expiry date and remaining days, on port 443 or any other port
- Verification of the certificate chain and the hostname
- Daily or weekly background checks in the time zone of your choice
- Email warnings below a configurable number of days, plus a report of all domains on demand
- Email delivery through SMTP, Google (Gmail API) or Microsoft (Graph API) with OAuth2
- Domain groups, search, status filters and sorting by remaining validity
- Internal targets: individually allowed hosts with private IP addresses
- User accounts with administrators, permission groups, account locks and password reset by email
- Activity and error log with search, filters and automatic deletion
- JSON export and import of the configuration, with encrypted credentials
- Interface in English and German

CertWatch has **no built-in second factor**. For access from the internet, consider a VPN or an
upstream login with multi-factor authentication.

## Setup

You need a computer or server with [Docker](https://docs.docker.com/get-started/get-docker/) and
Docker Compose v2, Git and internet access.

### 1. Download CertWatch

```sh
git clone https://github.com/Guendi/CertWatch.git
cd CertWatch/deploy
cp .env.example .env
```

### 2. Enter the address and key

Generate a key:

```sh
openssl rand -hex 32
```

Open `.env` in a text editor and set these two values:

| Value                     | Internal network                                 | Internet                        |
| ------------------------- | ------------------------------------------------ | ------------------------------- |
| `APP_BASE_URL`            | `http://192.168.1.10` (IP address of the server) | `https://certwatch.example.com` |
| `SETTINGS_ENCRYPTION_KEY` | the generated key                                | the generated key               |

- **Internet:** DNS must point to the server, and ports 80 and 443 must be open. The included Caddy
  proxy obtains and renews the HTTPS certificate automatically.
- **Internal network:** the connection is not encrypted, so passwords can be read on the network.
  Use plain HTTP only in networks you trust.
- **Key:** it protects the stored email credentials. Keep it secret, never commit it and store a
  copy outside the server. Without it, the credentials cannot be recovered.

### 3. Start CertWatch

```sh
docker compose up -d
```

This downloads the latest stable version. If there is no image for your system, Docker builds
CertWatch from source, which takes a few minutes.

### 4. Create the administrator

Open `APP_BASE_URL` in the browser. The page **First-time setup** asks for a one-time code, which the
server writes to its log when the page is first opened:

```sh
docker compose logs app
```

Look for `CertWatch: initial setup code`, enter the code and choose your username and password.

<img src="docs/images/setup.png" width="720" alt="First-time setup with code, username, email and password">

### 5. Add your domains

Under **My domains**, choose **Add domain**. CertWatch checks the certificate right away. Internal
servers must first be allowed under **Settings → Internal targets**.

<img src="docs/images/add-domain.png" width="720" alt="Dialog for adding a domain with an optional group">

### 6. Set up email

Under **Email**, enter your mail server and the recipient, or connect a
[Google](#set-up-google) or [Microsoft](#set-up-microsoft) account. Save, then test the delivery with
**Send email report**.

<img src="docs/images/email.png" width="720" alt="Email settings with SMTP server, sender, recipient and warning threshold">

### 7. Turn on automatic checks

Under **Scheduler**, choose the time and time zone, tick **Enable background checks** and save. From
now on, CertWatch checks all domains by itself and sends an email before a certificate expires.

<img src="docs/images/scheduler.png" width="720" alt="Schedule with daily check and scheduler status">

### If something does not work

| Problem                          | Solution                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The page does not open           | Run `docker compose ps` and `docker compose logs`. The address must match `APP_BASE_URL` exactly.       |
| Port 80 or 443 is already in use | See [Docker Compose](DEPLOYMENT.md#docker-compose) for other ports or an existing reverse proxy.        |
| The setup code is rejected       | A restart generates a new code. Reload the page and use the latest code from the log.                   |
| An internal server is rejected   | Allow it under **Settings → Internal targets**, see [Internal targets](DEPLOYMENT.md#internal-targets). |

Updates, backups, an existing reverse proxy and running without Docker are described in
[DEPLOYMENT.md](DEPLOYMENT.md).

## Local development

Node.js 26 (LTS) is required.

```sh
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

Open http://localhost:3000; the code for the first-time setup appears in the terminal. Before saving
email credentials, replace the placeholder for `SETTINGS_ENCRYPTION_KEY` in `.env` with a key of
your own.

`npm run dev` starts the web server **and** the scheduler; if one of them ends, the other is stopped
as well. The database is `prisma/dev.db`; relative paths in `DATABASE_URL` refer to `prisma/`. Stop
both processes before running `npm run db:setup`, because it also sets the SQLite journal mode.

| Command                                  | Purpose                                                     |
| ---------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                            | Web server and scheduler for development                    |
| `npm run build`, then `npm start`        | Try the production build locally, including the scheduler   |
| `npm run dev:web`, `npm run start:web`   | Web server only                                             |
| `npm run scheduler`                      | Scheduler only; `npm run scheduler -- --once` runs it once  |
| `npm run db:setup`                       | Create the database or apply new migrations                 |
| `npm run typecheck`, `npm test`          | TypeScript check and unit tests                             |
| `npm run test:ui`                        | Browser tests with Playwright                               |
| `npm run test:smoke`                     | Real TLS check of example.com, stored in SQLite and removed |
| `npm run format`, `npm run format:check` | Format with Prettier or only check the formatting           |

Run only one permanent scheduler per database.

### Tests

- **Unit tests** (`node:test`) are in `tests/unit`, usually one file per module in `src/lib`. They
  use neither the network nor your development database.
- **Browser tests** (Playwright) are in `tests/*.spec.ts`. They use a development server on port
  3002 and create temporary `e2e-*` users and permission groups, which are removed at the end. On
  Windows they use the installed Edge browser; elsewhere, run `npx playwright install chromium`
  first.
- **Coverage:** `npm run test:coverage` measures how much of `src/lib` the unit tests run and fails
  below the minimum values in `.c8rc.json`. Files without any test count as 0 %. Pages, components
  and server actions are covered by the browser tests and are not part of this figure.
- With the environment variable `CI` set, Playwright tests a finished build and starts only the web
  server. Use a separate database for this, for example `DATABASE_URL=file:./ci.db`, and an
  encryption key generated only for tests.

## Using CertWatch

### Overview and domains

**Overview** (`/`) shows key figures for certificates, logs, email delivery and the scheduler. Each
card links to the matching page. The email card checks whether all required fields are filled in; it
does not send a test message.

![Overview with key figures for certificates, logs, email and scheduler](docs/images/overview.png)

**My domains** (`/domains`) contains the domain list. You can enter a domain, a domain with a port
(`example.com:4432`) or a full URL; IP addresses are not accepted. Domains can be assigned to
groups, for example by server or customer.

| Status        | Meaning                                                                  |
| ------------- | ------------------------------------------------------------------------ |
| Valid         | Valid for more than 30 days                                              |
| Expiring soon | 30 days or less remaining                                                |
| Expired       | The expiry date has passed                                               |
| Check failed  | Not reachable, not trusted, not yet valid or issued for another hostname |

The 30 days in this list are fixed. The threshold for emails is configured separately.

### Certificate checks

A check runs when a domain is added, when you choose **Check all** or **Check again**, and through
the scheduler. Opening a page never triggers a check. A TLS connection times out after 10 seconds.

Only public addresses are checked by default. CertWatch verifies every DNS answer and connects
directly to the verified address. Internal hosts, including internal mail servers, must be allowed
under **Settings → Internal targets** with their exact hostname, port and IP addresses; see
[Internal targets](DEPLOYMENT.md#internal-targets).

### Scheduler

Under **Scheduler** (`/scheduler`) you choose daily or weekly checks, the time and the time zone.
The initial values are daily at 00:00 in Europe/Zurich, disabled. The local time stays the same when
daylight saving time changes. A missed run is made up once when the scheduler starts again.

The page shows the next and last run, the last error and whether the scheduler is reachable. It
reports every 10 seconds and counts as unreachable after 90 seconds. This is detected when a page is
opened; to be alerted independently, monitor the process with an external tool.

### Email

Under **Email** (`/mail`) you configure the delivery method, recipient, warning threshold and email
language.

- **Warnings:** every scheduled check sends an email if at least one certificate has expired or is
  below the threshold. Checks started by hand show their result on the page and send no email, so
  enable the [scheduler](#scheduler) to receive warnings. Unknown expiry dates do not trigger a warning.
- **Send email report** sends the stored results of all domains without running a new check.
- A success message means that the mail provider accepted the message, not that it was delivered to
  the inbox.

| Delivery method         | Sign-in                                            | Suitable for                        |
| ----------------------- | -------------------------------------------------- | ----------------------------------- |
| SMTP                    | Username and password or app password              | Own mail servers, hosting providers |
| Google / Gmail          | OAuth2 with client ID, client secret and one login | Gmail and Google Workspace          |
| Microsoft / Outlook.com | OAuth2 with client ID, client secret and one login | Outlook.com and Microsoft 365       |

**SMTP:** port 465 normally uses **Direct TLS**. Without this option, STARTTLS is required, as usual
on port 587. If the SMTP host or user changes, the password must be entered again so that it is
never sent to a different server.

**Google and Microsoft:** save the client ID and client secret first, then choose **Connect
account**. Register the displayed redirect URI, `<APP_BASE_URL>/api/mail-oauth/callback`, exactly as
shown, and open CertWatch through that same address. Both providers require HTTPS, except for
`localhost`.

#### Set up Google

1. Create a project in the Google Cloud Console and enable the **Gmail API**.
2. Configure the OAuth consent screen ("Internal" for Workspace, otherwise "External") and add the
   scope `https://www.googleapis.com/auth/gmail.send`. It only allows sending, not reading.
3. Create an OAuth client ID of type **Web application** and enter the redirect URI.
4. Save the client ID and client secret in CertWatch, choose **Connect account** and sign in with
   the sending account.

Sign-ins of external apps in "Testing" status expire after seven days. For permanent operation, set
the app to "In production" and connect again. Without verification by Google, a warning appears
during sign-in. The sender must be the connected account or one of its configured aliases.

#### Set up Microsoft

1. Register an app in Microsoft Entra ID. For Outlook.com, allow accounts in any organizational
   directory and personal Microsoft accounts.
2. Add the platform **Web** with the redirect URI, create a client secret and note its expiry date.
3. Add the **delegated** permission `Mail.Send`.
4. In CertWatch, enter the tenant (`consumers` for Outlook.com, `common` or your tenant ID), client
   ID, client secret and **Client secret expires on**. Save and choose **Connect account**.

A sender other than the connected account needs "Send as" rights for that mailbox.

Microsoft client secrets expire, and email delivery stops when they do. From 30 days before the
stored expiry date, checks therefore send a reminder at most every seven days. **Download calendar
entry** provides an `.ics` file with the same reminder. After renewing, save both the new secret and
the new date; the account stays connected.

### Backup and import

**Settings → Import / export** downloads the domains with their groups and the email and scheduler
settings as JSON, or replaces them with a previous export (at most 5 MB).

- Not included: users, permission groups, internal targets, logs, log retention, check results and
  groups without domains. Back up the [whole database](DEPLOYMENT.md#database-and-backup) for these.
- Credentials stay encrypted and can only be imported with the same `SETTINGS_ENCRYPTION_KEY`. If
  the key does not match, the import continues without them and keeps the existing credentials.
- Only administrators can import the mail server, sender and connected accounts.
- An invalid or duplicate domain rejects the whole import; nothing is changed.

### Groups

**Settings → Groups** creates, renames and deletes domain groups. When a group is deleted, its
domains are kept and can be moved to another group. These groups are unrelated to permission groups.

### Logs

**Logs** (`/logs`) records sign-ins, changes, checks, emails and errors with time, source, user or
IP address. Times are always shown in the Europe/Zurich time zone. Entries can be deleted
individually, completely or automatically after a number of days (0 keeps them indefinitely, which
is the initial value). Passwords and other credentials are not logged. If the database is
unavailable, entries go to the process output instead.

![Log with time, source, domain, user and message](docs/images/logs.png)

### Language

The interface is available in English (default) and German. The selection is in the sidebar, or in
the header on small screens, and is stored in a cookie for each browser. Emails use their own
setting, **Email language**, because the scheduler sends them without a browser. Log messages are
always in English.

## Accounts and permissions

Every page, server action and API route requires a signed-in user, except for the pages for signing
in, first-time setup and resetting a password.

### Signing in

- Sign in with a username or email address. Passwords have 12 to 128 characters and are stored only
  as scrypt hashes. A session lasts seven days.
- After three failed attempts in a row, an account is locked for 15 minutes. Administrators can
  unlock it earlier. The interface does not reveal whether an account exists or is locked.
- Browsers that have already signed in to the account have their own limit of ten attempts in 15
  minutes. This way, nobody who merely knows a username can lock out its owner.
- After 20 failed attempts in five minutes, further attempts from the same IP address (for IPv6, the
  same /64 network) are rejected. This also covers the first-time setup and password reset. It
  relies on the proxy sending the real address; attacks from many addresses must be limited at the
  proxy.

### Password reset

**Forgot your password?** sends a link that is valid for 60 minutes and can be used once. It
requires a configured email delivery and `APP_BASE_URL`; the link is never derived from the request,
so it cannot be redirected to another site. The response is the same for unknown accounts. Setting
the new password ends all sessions of the user.

### Managing accounts

- **My account** (`/account`): change your profile picture, email address and password. Email
  address and password require the current password; a new password ends all other sessions.
- **Users** (`/users`, administrators only): search, create, lock, unlock and delete users, change
  role, group and email address, or set a new password. A manual lock ends the user's sessions and applies
  until an administrator removes it. The last administrator cannot be deleted or lose the role.
- **Permission groups** (`/permission-groups`, administrators only): every user who is not an
  administrator belongs to exactly one group and receives its permissions. Changes apply
  immediately. A group with members cannot be deleted. A new installation has no groups yet;
  **New group** creates one directly while adding a user.

Administrators can do everything. All signed-in users can view the overview, the domain list and the
scheduler. Groups can additionally grant:

| Permission       | Allows                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| `domains.manage` | Add and delete domains, change their group                              |
| `domains.check`  | Check certificates                                                      |
| `mail.configure` | Change recipient, warning threshold and email language, send the report |
| `scheduler.edit` | Change the schedule                                                     |
| `logs.read`      | Read logs                                                               |
| `logs.delete`    | Delete logs                                                             |
| `system.manage`  | Settings: backup, domain groups and internal targets                    |

User management, the mail server, the sender and connected accounts are reserved for administrators.
Password reset links are sent through the mail server, so anyone able to redirect it could take over
accounts.

## Code overview

| Path                   | Content                                                       |
| ---------------------- | ------------------------------------------------------------- |
| `src/app`              | Pages, server actions and API routes                          |
| `src/components`       | Components by area; reusable building blocks in `ui`          |
| `src/hooks`            | Client state and server calls, separate from the presentation |
| `src/lib`              | Application logic without user interface                      |
| `src/lib/data`         | All database access                                           |
| `src/lib/schemas`      | Zod schemas shared by browser and server                      |
| `src/lib/i18n`         | Languages, dictionaries and translator                        |
| `scripts/scheduler.ts` | Background process for scheduled checks and log cleanup       |
| `prisma`               | Database schema and migrations                                |
| `deploy`               | Docker Compose setup with Caddy                               |

Good starting points in `src/lib`: `monitor.ts` and `certificates.ts` (checks and warnings),
`scheduler.ts` and `schedule.ts` (due runs), `mail.ts` and `mail-oauth.ts` (delivery), `auth.ts`,
`users.ts` and `roles.ts` (access) and `secret-crypto.ts` (encryption).

A few conventions:

- **Database:** pages, actions and other modules use the functions in `src/lib/data` instead of
  accessing Prisma directly. The Prisma client is generated in `src/generated/prisma`.
- **Access:** `src/proxy.ts` only redirects visitors without a cookie. The binding check is in every
  page (`requirePagePermission`), server action (`requireActionPermission`) and route handler
  (`authorizeRequest`).
- **Validation:** browser and server use the same schema; the server decides. Errors are dictionary
  keys and appear next to the affected field.
- **Translations:** `src/lib/i18n/messages/en.ts` is the reference, and every text also needs an
  entry in `de.ts`. TypeScript and a unit test check that keys and placeholders match. A further
  language needs a dictionary and entries in `locales.ts` and `translate.ts`.
- **`server-only`:** modules that are also loaded by the scheduler or the unit tests, such as
  `src/lib/data`, must not import `server-only`, because the import fails outside Next.js.
- **Styling:** Tailwind CSS 4 with shared colours, fonts and breakpoints in `src/app/globals.css`.
- **Development server:** it uses Webpack because Turbopack crashed on Windows with the directory
  links created by Prisma.

## Versions and releases

| Version          | Image tag                  | Created                                 |
| ---------------- | -------------------------- | --------------------------------------- |
| Stable (default) | `latest`, `1.2`, `1.2.0`   | by a tag such as `v1.2.0`               |
| Pre-release      | `1.2.0-rc.1`               | by a tag such as `v1.2.0-rc.1`          |
| Canary           | `canary`, `1.2.1-canary.3` | automatically by every change on `main` |

All versions and their changes are listed under
[Releases](https://github.com/Guendi/CertWatch/releases). The list is generated from the titles of the
merged pull requests, so choose titles that users understand. Canary versions are numbered
automatically and lead to the next version: `v1.2.1-canary.1` is the first one after `v1.2.0`.

[Choose the version](DEPLOYMENT.md#choosing-a-version) with `CERTWATCH_VERSION` in `deploy/.env`.
Images are only published after all checks have passed. The latest release is rebuilt every month so
that it contains current security updates for Node.js and Debian.

To publish a release:

1. Set the new version in a pull request with `npm version <patch|minor|major> --no-git-tag-version`
   and merge it. Use `patch` for corrections, `minor` for new features and `major` if users have to
   change something.
2. Tag the merged state of `main`. The tag must match the version in `package.json`:

   ```sh
   git switch main
   git pull
   git tag v1.2.0
   git push origin v1.2.0
   ```

GitHub Actions then runs the checks, publishes the image and creates the release with a list of all
changes since the last stable version.

## Security

SMTP password, client secrets and refresh tokens are encrypted with AES-256-GCM in the database and
never returned to the browser. Without `SETTINGS_ENCRYPTION_KEY` they cannot be recovered. Use HTTPS
as soon as CertWatch is reachable from outside a trusted network, and give the permission
`system.manage` only to people you trust, because it allows connections to internal hosts.

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

MIT with Commons Clause, source available; see [LICENSE](LICENSE).

You may use, change and share CertWatch free of charge, also within companies. Selling it or
offering it as a paid service is not allowed.
