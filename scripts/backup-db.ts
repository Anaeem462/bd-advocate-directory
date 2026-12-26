/**
 * Database backup helper using pg_dump (custom format) with optional retention pruning.
 * Usage: `npm run db:backup`
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const backupDir = path.resolve(process.cwd(), "backups");
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outFile = path.join(backupDir, `bd_advocate_${stamp}.dump`);
const pgDump = process.env.PG_DUMP_PATH || "pg_dump";

try {
  execFileSync(pgDump, ["--format=custom", "--no-owner", "--file", outFile, databaseUrl], {
    stdio: "inherit",
  });
  console.log(`Backup written to ${outFile}`);

  // Keep last 30 backups
  const files = fs
    .readdirSync(backupDir)
    .filter((f) => f.endsWith(".dump"))
    .sort()
    .reverse();
  for (const old of files.slice(30)) {
    fs.unlinkSync(path.join(backupDir, old));
    console.log(`Removed old backup: ${old}`);
  }
} catch (err) {
  console.error("pg_dump failed:", err);
  process.exit(1);
}
