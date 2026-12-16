// Windows service entry point for Clinic EMR (run by WinSW as the "ClinicEMR" service).
// Loads settings from %ProgramData%\ClinicEMR\config.env, applies database
// migrations, then starts the Next.js server.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)); // <install>\service
const installDir = path.resolve(here, "..");
const appDir = path.join(installDir, "app");
const dataDir = process.env.CLINIC_DATA || path.join(process.env.ProgramData || "C:\\ProgramData", "ClinicEMR");

const config = {};
for (const line of readFileSync(path.join(dataDir, "config.env"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
  if (m) config[m[1]] = m[2];
}

Object.assign(process.env, {
  NODE_ENV: "production",
  NEXT_TELEMETRY_DISABLED: "1",
  HOSTNAME: "0.0.0.0",
  PORT: config.APP_PORT || "8080",
  TZ: config.TZ || "Africa/Cairo",
  COOKIE_SECURE: config.COOKIE_SECURE || "false",
  SESSION_SECRET: config.SESSION_SECRET,
  DATA_DIR: dataDir,
  DATABASE_URL: `postgres://clinic:${encodeURIComponent(config.DB_PASSWORD)}@127.0.0.1:${config.DB_PORT || "54329"}/clinic`,
  // so the "download backup now" button can find pg_dump.exe
  PATH: `${path.join(installDir, "pgsql", "bin")};${process.env.PATH || ""}`,
});

if (process.argv[2] === "--reset-password") {
  process.argv.splice(2, 1);
  await import(pathToFileURL(path.join(appDir, "scripts", "reset-password.mjs")).href);
} else {
  console.log(`[clinic-emr] ${new Date().toISOString()} starting on port ${process.env.PORT}`);
  await import(pathToFileURL(path.join(appDir, "scripts", "migrate.mjs")).href);
  process.chdir(appDir);
  await import(pathToFileURL(path.join(appDir, "server.js")).href);
}
