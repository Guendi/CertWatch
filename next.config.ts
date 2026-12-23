import type { NextConfig } from "next";
import { BACKUP_MAX_BYTES } from "./src/lib/backup-limits";

/** Extra bytes for boundary lines and field names that the browser wraps around the file. */
const UPLOAD_OVERHEAD_BYTES = 100_000;

/** React loads changes via `eval` in development mode; a production build does not need that. */
const DEV_SCRIPT_SOURCE = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

/**
 * Next.js embeds initial data as an inline script, so 'unsafe-inline' remains necessary. The policy
 * still prevents foreign scripts, data leaks to other servers and embedding.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV_SCRIPT_SOURCE}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/**
 * HSTS is deliberately set by the HTTPS proxy: otherwise it would apply to all services under the
 * same hostname.
 */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // Together with agentUpgrade, keeps "next dev" from writing an AGENTS.md into the project.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: BACKUP_MAX_BYTES + UPLOAD_OVERHEAD_BYTES },
  },
  async headers() {
    // The profile picture sets its own, stricter policy (src/app/api/avatar/route.ts).
    return [{ source: "/((?!api/avatar).*)", headers: SECURITY_HEADERS }];
  },
  // Builds a self-contained production server for downloads and Docker.
  output: "standalone",
  turbopack: {},
  webpack(config, { dev }) {
    if (dev) {
      // SQLite heartbeats are data changes, not changes to the source code.
      const ignored = config.watchOptions?.ignored;
      config.watchOptions = {
        ...config.watchOptions,
        ignored:
          ignored instanceof RegExp
            ? new RegExp(
                `${ignored.source}|\\.(?:db|sqlite)(?:-(?:journal|wal|shm))?$`,
                ignored.flags,
              )
            : [
                ...(Array.isArray(ignored) ? ignored : ignored ? [ignored] : []),
                "**/*.db",
                "**/*.db-journal",
                "**/*.db-wal",
                "**/*.db-shm",
                "**/*.sqlite",
                "**/*.sqlite-journal",
                "**/*.sqlite-wal",
                "**/*.sqlite-shm",
              ],
      };
    }
    return config;
  },
};

export default config;
