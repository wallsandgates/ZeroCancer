import fs from "fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs
    .readFileSync(".dev.vars", "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf("=");
      let value = line.slice(i + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return [line.slice(0, i).trim(), value];
    }),
);

console.log("has service role", Boolean(env.SUPABASE_SERVICE_ROLE_KEY));
console.log("has anon", Boolean(env.SUPABASE_ANON_KEY));

const { Client } = await import("pg").catch(() => ({ Client: null }));
if (!Client) {
  // use prisma
  const { createRequire } = await import("module");
  const require = createRequire(import.meta.url);
  const { PrismaClient } = require("@prisma/client");
  const url = env.DIRECT_URL || env.DATABASE_URL;
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  const rows = await prisma.$queryRawUnsafe(`
    SELECT c.relname AS table_name, c.relrowsecurity AS rls
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN ('ScreeningReport','PatientProfile','User','Waitlist','Appointment','CenterEnrollmentRequest')
    ORDER BY 1
  `);
  console.log(rows);
  const policies = await prisma.$queryRawUnsafe(`
    SELECT tablename, policyname, cmd, roles::text
    FROM pg_policies
    WHERE tablename IN ('ScreeningReport','PatientProfile','User','Waitlist')
    ORDER BY 1,2
  `);
  console.log(policies);
  await prisma.$disconnect();
} else {
  console.log("pg available");
}
