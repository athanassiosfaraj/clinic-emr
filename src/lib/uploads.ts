import path from "node:path";

/** Where uploaded patient files and backups live. Set DATA_DIR in production (Docker uses /data). */
const DATA_DIR = process.env.DATA_DIR || "data";

export function uploadDir() {
  return path.resolve(DATA_DIR, "uploads");
}

export function backupDir() {
  return path.resolve(DATA_DIR, "backups");
}
