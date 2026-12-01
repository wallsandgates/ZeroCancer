import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

function loadDevVars() {
  const env = {};
  for (const line of fs.readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i === -1) continue;
    let value = line.slice(i + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[line.slice(0, i).trim()] = value;
  }
  return env;
}

const env = loadDevVars();
const url = env.DIRECT_URL || env.DATABASE_URL;
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient({ datasources: { db: { url } } });

await prisma.$executeRawUnsafe(
  `ALTER TABLE "ScreeningReport" DISABLE ROW LEVEL SECURITY`,
);
const rows = await prisma.$queryRawUnsafe(
  `SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relname='ScreeningReport'`,
);
console.log(rows);
await prisma.$disconnect();
