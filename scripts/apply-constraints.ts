import fs from "fs";
import path from "path";
import { prisma } from "../src/lib/db";

async function main() {
  const sqlPath = path.resolve(process.cwd(), "prisma/sql/0001_constraints.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");
  await prisma.$executeRawUnsafe(sql);
  console.log("Applied PostgreSQL CHECK constraints from prisma/sql/0001_constraints.sql");
}

main()
  .catch((err) => {
    console.error("Failed to apply constraints:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
