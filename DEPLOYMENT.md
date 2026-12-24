# Deployment

The supported way to run CertWatch is Docker Compose with the files in `deploy/`. An
[existing reverse proxy](#existing-reverse-proxy) can be used instead of the included one, and
CertWatch also runs [from source with Node.js](#running-from-source-with-nodejs).

## Docker Compose

You need Docker with Compose v2 and internet access. In the folder `deploy`:

```sh
cp .env.example .env
# Edit .env: set APP_BASE_URL and SETTINGS_ENCRYPTION_KEY (openssl rand -hex 32).
docker compose up -d
```

Compose starts two services: `app` (web server and scheduler) and `proxy` (Caddy). `APP_BASE_URL`
determines how CertWatch is reachable:

| Operation        | `APP_BASE_URL`                  | Requirements and consequences                                                                           |
| ---------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Internet         | `https://certwatch.example.com` | DNS points to the server, ports 80 and 443 are open. Caddy obtains and renews the certificate.          |
| Internal network | `http://192.168.1.10`           | Not encrypted: passwords can be read on the network. Google and Microsoft accounts cannot be connected. |
| Existing proxy   | its `https://` address          | Start only `app`, see [Existing reverse proxy](#existing-reverse-proxy).                                |

- Use plain HTTP only in networks you trust.
- The address must match exactly; Caddy does not serve the application under other names or IP
  addresses.
- If ports 80 and 443 are in use (e.g. on a NAS), change `HTTP_PORT` and `HTTPS_PORT` for an
  internal network and add the HTTP port to `APP_BASE_URL`. The automatic certificate needs ports 80
  and 443; in that case, use the proxy already running there.
- On the internet, set `HSTS_SECONDS=31536000` once HTTPS works. Browsers then use only HTTPS for
  this hostname for one year.
- A server on the internet can only check internal certificates and use internal mail servers
  through a VPN.
- With Docker Desktop, the application often sees one shared IP address for all visitors, so the
  limit on failed sign-ins applies to all of them together. Use Docker on Linux for permanent
  operation.

### First-time setup

Open `APP_BASE_URL` in the browser. As long as there is no user, the page for creating the first
administrator appears. It asks for a one-time code, which the server writes to its log when the page
is opened:

```sh
docker compose logs app
```

Look for `CertWatch: initial setup code`. A restart generates a new code. Complete the setup right
after the first start.

### Choosing a version

`CERTWATCH_VERSION` in `deploy/.env` determines which image is used:

| Value            | Meaning                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| `latest`         | Newest stable version (default)                                              |
| `1.2`            | Newest correction of version 1.2; new features only after changing the value |
| `1.2.0`          | Exactly this version; it receives no corrections                             |
| `canary`         | Current development from `main`                                              |
| `1.2.1-canary.3` | Exactly this state of the development                                        |

[Releases](https://github.com/Guendi/CertWatch/releases) shows what changed in each version.

**Warning:** use canary versions only for testing and with a separate installation. It can change the
database in a way that a stable version cannot read, and there is no automatic way back.

### Updates

The images are rebuilt every month with current security updates for Node.js and Debian. Run these
commands about once a month, and immediately after critical vulnerabilities.
[Back up the data](#database-and-backup) first; there is no automatic way back to an older database
version.

In the folder `deploy`:

```sh
git pull
docker compose pull
docker compose up -d
```

`git pull` updates the Compose files. Database migrations run automatically when the container
starts. Data and certificates are kept.

### Building the image yourself

The published images are for x86-64 (amd64). On other systems such as a Raspberry Pi, or if no image
is available, `docker compose up -d` builds CertWatch from the source code in this folder. Check out
the release you want first, because `main` contains the current development:

```sh
git fetch --tags
git checkout v1.2.0
docker compose build --pull
docker compose up -d
```

Security updates then only arrive when you repeat these commands with the newest release. Use
`docker compose pull proxy` to update Caddy.

**Warning:** `docker compose down -v` permanently deletes the database and the certificates.

## Configuration

### Environment variables

For Docker Compose, these values are in `deploy/.env`:

| Variable                  | Default  | Purpose                                                                   |
| ------------------------- | -------- | ------------------------------------------------------------------------- |
| `APP_BASE_URL`            | required | Address in the browser, without a trailing slash                          |
| `SETTINGS_ENCRYPTION_KEY` | required | Key for stored credentials, see [Encryption key](#encryption-key)         |
| `HSTS_SECONDS`            | `0`      | Duration for which browsers enforce HTTPS (sent by Caddy)                 |
| `SQLITE_JOURNAL_MODE`     | `wal`    | `wal` or `delete`, see [Database and backup](#database-and-backup)        |
| `CERTWATCH_VERSION`       | `latest` | Version of the image, see [Choosing a version](#choosing-a-version)       |
| `HTTP_PORT`               | `80`     | HTTP port of Caddy                                                        |
| `HTTPS_PORT`              | `443`    | HTTPS port of Caddy                                                       |
| `APP_PORT`                | `3101`   | Port of the application on `127.0.0.1` of the host, for an existing proxy |

When running from source, the application itself reads these variables:

| Variable                  | Default           | Purpose                                                        |
| ------------------------- | ----------------- | -------------------------------------------------------------- |
| `SETTINGS_ENCRYPTION_KEY` | none              | As above; without it, credentials cannot be saved              |
| `APP_BASE_URL`            | empty             | Public address for OAuth redirect URIs and links in emails     |
| `DATABASE_URL`            | `file:./dev.db`   | SQLite file; relative paths refer to `prisma/`                 |
| `SQLITE_JOURNAL_MODE`     | `wal`             | As above                                                       |
| `CLIENT_IP_HEADER`        | `x-forwarded-for` | Header from which the client IP address is read behind a proxy |
| `HOSTNAME`                | `0.0.0.0`         | Address on which `scripts/start-production.sh` listens         |
| `PORT`                    | `3000`            | Port on which `scripts/start-production.sh` listens            |

`APP_BASE_URL` is used for two features:

- **Google and Microsoft:** the redirect URI `<APP_BASE_URL>/api/mail-oauth/callback` must be
  registered with the provider exactly like this. Both require HTTPS, except for `localhost`.
  Without the variable, the address is derived from the request headers.
- **Password reset by email:** the link is built only from this value, never from the request
  headers, because attackers could otherwise create links to their own domain. Without it, or
  without configured email delivery, the feature is turned off.

### Encryption key

`SETTINGS_ENCRYPTION_KEY` encrypts the SMTP password, client secrets and refresh tokens in the
database and in exported backups. It is 32 bytes long, written as 64 hexadecimal characters or
Base64. Generate it once:

```sh
openssl rand -hex 32
```

Or with Node.js, also in PowerShell:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

- Never commit the key, bake it into an image or share it. Restrict access to the file that contains
  it, for example with `chmod 600 .env`.
- Store a copy outside the server, separate from the database backups.
- Keep it unchanged for all updates. With a different key, stored credentials and those in exported
  backups can no longer be read: passwords and client secrets must be entered again, and Google or
  Microsoft accounts must be reconnected.

## HTTPS and proxy headers

The application itself only speaks HTTP. The included Caddy proxy takes care of HTTPS and all
headers; this section applies if you use your own proxy.

The proxy must set these headers itself and discard values sent by the visitor:

| Header              | Value                     | Used for                                            |
| ------------------- | ------------------------- | --------------------------------------------------- |
| `x-forwarded-for`   | IP address of the visitor | Limit on failed sign-ins, logs                      |
| `x-forwarded-host`  | Hostname in the browser   | Verifying the origin of form submissions, redirects |
| `x-forwarded-proto` | `https`                   | `Secure` attribute of the session cookie            |

If the proxy only appends to `x-forwarded-for`, visitors can choose their own address and bypass the
limit: the application reads the first entry.

Also redirect HTTP to HTTPS and enable HSTS in the proxy. The application does not set HSTS itself,
because it applies to all services under the same hostname. The limit on failed sign-ins counts per
IP address; an additional limit in the proxy helps against attacks from many addresses.

CertWatch has no built-in second factor. For access from the internet, consider a VPN or an upstream
login with multi-factor authentication.

### Existing reverse proxy

Set `APP_BASE_URL` to the `https://` address of your proxy and start only the application:

```sh
docker compose up -d app
```

It is then reachable at `127.0.0.1:3101` (`APP_PORT`) and only from the host itself, so nobody can
bypass the proxy. Point the proxy to this address. For updates, run
`docker compose pull app` and `docker compose up -d app`.

An example for nginx, inside the `server` block for HTTPS:

```nginx
location / {
    proxy_pass http://127.0.0.1:3101;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    # Backup files may be up to 5 MB.
    client_max_body_size 6m;
}
```

## Database and backup

With Docker Compose, the database is `/data/certwatch.db` in the volume `certwatch_data`. The volume
`certwatch_caddy` contains the certificates of the proxy, which Caddy can obtain again.

`SQLITE_JOURNAL_MODE` determines how SQLite writes changes. A new value applies from the next start
and keeps all data; anything other than these two values prevents the start.

| Value    | Effect                                                                                      |
| -------- | ------------------------------------------------------------------------------------------- |
| `wal`    | Default. Reading and writing do not block each other, even while the scheduler is checking. |
| `delete` | Writing briefly blocks reading. Use it for databases on network drives (SMB, NFS).          |

SQLite on network drives remains error-prone even with `delete`; a Docker volume or a local path is
the better choice.

With `wal`, the latest data may only be in `certwatch.db-wal`. Therefore, always **stop the
application and back up the whole volume**, never just `certwatch.db`. In the folder `deploy`:

```sh
docker compose stop app
docker run --rm --user root -v certwatch_data:/data:ro -v "$HOME:/backup" \
  ghcr.io/guendi/certwatch:latest \
  tar -czf /backup/certwatch-data.tar.gz -C /data .
docker compose start app
```

The archive contains email addresses, password hashes and encrypted credentials: store it securely.
Back up `deploy/.env` as well, but separately, because it contains the key.

To restore the archive, replace the current database. This deletes the existing data. On a new
server, first start CertWatch once with the original `.env`, so that the image and volume exist.

```sh
docker compose stop app
docker run --rm --user root -v certwatch_data:/data -v "$HOME:/backup:ro" \
  ghcr.io/guendi/certwatch:latest \
  sh -c "rm -f /data/certwatch.db* && tar -xzf /backup/certwatch-data.tar.gz -C /data"
docker compose start app
```

The JSON export under **Settings → Import / export** is not a complete backup: it does not contain
users, permission groups, internal targets or logs.

## Internal targets

By default, CertWatch only connects to public addresses, both for certificate checks and for the
SMTP server. Internal hosts must be allowed individually under **Settings → Internal targets**:

1. Enter the domain name without a URL or port, for example `server01.example.com`.
2. Enter the port, for example `4432`; an empty field means 443. For a mail server, use its SMTP
   port, for example `587`.
3. Enter the fixed private IP addresses of the host.

Then add the domain as `server01.example.com:4432` under **My domains**.

![Settings with an allowed internal target](docs/images/internal-targets.png)

- An entry applies only to exactly this hostname, port and these addresses. Allowed are private IPv4
  addresses (RFC 1918) and IPv6 unique local addresses; subnets, wildcards, loopback and link-local
  addresses are not.
- All DNS answers for the hostname must be included in the entry. DNS must resolve the name from
  inside the container, and the firewall must allow the connection; the entry changes neither.
- The certificate chain and hostname are still verified. A certificate from a private certificate
  authority is therefore shown as not trusted.
- Changes apply to new connections without a restart.
- Entries are stored in the database. The JSON export does not contain them, and an import does not
  change them.

Internal targets can be managed by administrators and members of groups with the permission
`system.manage`. Give it only to people you trust, because it opens access to internal services.

## Running from source with Node.js

You need Linux with glibc (e.g. Debian; not Alpine), OpenSSL, Node.js 26 (LTS) and internet access
for the npm packages. Windows and macOS have not been tested for permanent operation.

Build the application in the project folder:

```sh
npm ci
npm run build
node scripts/package-standalone.mjs
```

This creates the complete application in `.artifacts/standalone`, without `.env` files, databases
and `node_modules`. Install its dependencies and start it:

```sh
cd .artifacts/standalone
npm ci --omit=dev
export DATABASE_URL=file:/var/lib/certwatch/certwatch.db
export HOSTNAME=127.0.0.1
export PORT=3101
export APP_BASE_URL=https://certwatch.example.com
export SETTINGS_ENCRYPTION_KEY=<64-hex-characters>
sh scripts/start-production.sh
```

The script applies database migrations and then runs the web server and scheduler together. The
code for the first-time setup appears in its output when the page is first opened.

- The user running the application needs write access to the database folder. Keep the database
  outside `.artifacts/standalone`, because every build recreates that folder.
- Put a [reverse proxy](#https-and-proxy-headers) in front of it. With `HOSTNAME=127.0.0.1`, only a
  proxy on the same host can reach the application.
- Use a process manager such as systemd to start it at boot and after errors, and store the key in a
  file that only this service can read.
- To update, stop the application, back up the database folder, fetch the new source code and repeat
  the steps above. Update Node.js and the operating system regularly as well.
