// Applies database migrations and makes sure the settings row exists.
// Runs automatically when the Docker container starts.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/clinic";

let sql;
for (let attempt = 1; ; attempt++) {
  try {
    sql = postgres(url, { max: 1, onnotice: () => {} });
    await sql`select 1`;
    break;
  } catch (e) {
    if (attempt >= 30) throw e;
    console.log(`Waiting for database (${attempt})...`);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

await migrate(drizzle(sql), { migrationsFolder: path.join(here, "..", "drizzle") });
await sql`insert into clinic_settings (id) values (1) on conflict (id) do nothing`;
console.log("Database is up to date.");
await sql.end();
