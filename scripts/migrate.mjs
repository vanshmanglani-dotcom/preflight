// Applies Drizzle migrations from ./drizzle before each Vercel build.
// Skipped locally: the dev database was set up by hand.
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

if (!process.env.VERCEL) {
  console.log("[migrate] not on Vercel, skipping");
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.error("[migrate] DATABASE_URL is not set");
  process.exit(1);
}
await migrate(drizzle(neon(process.env.DATABASE_URL)), { migrationsFolder: "./drizzle" });
console.log("[migrate] database is up to date");
