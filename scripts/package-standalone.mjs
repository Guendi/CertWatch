import { cp, mkdir, rm } from "node:fs/promises";
import { basename, resolve, sep } from "node:path";

// Adds the scheduler, migrations and their runtime dependencies to the Next server.
const target = resolve(".artifacts/standalone");
// The traced modules are incomplete and contain binaries of the build system;
// the target system installs them with "npm ci --omit=dev" instead.
const tracedModules = resolve(".next/standalone/node_modules");
// Repeated builds must not contain old environment files or modules.
await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
await mkdir(target, { recursive: true });
await cp(".next/standalone", target, {
  recursive: true,
  dereference: true,
  // Next may copy local environment files as well; they never belong in downloads.
  // cp passes the path relative to the source, so resolve it before comparing.
  filter: (path) => {
    const full = resolve(path);
    return (
      !basename(path).startsWith(".env") &&
      full !== tracedModules &&
      !full.startsWith(tracedModules + sep) &&
      !/\.(?:db|sqlite)(?:-(?:wal|shm|journal))?$/.test(path)
    );
  },
});
await cp(".next/static", `${target}/.next/static`, { recursive: true });
for (const entry of [
  "scripts",
  "prisma.config.ts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
]) {
  await cp(entry, `${target}/${entry}`, { recursive: true, dereference: true });
}
// Dev dependencies such as Playwright, TypeScript and Tailwind do not belong in the download.
for (const entry of ["lib", "generated", "types"]) {
  await cp(`src/${entry}`, `${target}/src/${entry}`, { recursive: true });
}
// Copy only the schema and migrations; local databases and .env stay out.
await cp("prisma/schema.prisma", `${target}/prisma/schema.prisma`);
await cp("prisma/migrations", `${target}/prisma/migrations`, { recursive: true });
