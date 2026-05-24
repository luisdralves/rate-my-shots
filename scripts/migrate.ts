import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { slugify } from "../src/db/slugify.ts";

const sqlite = new Database(
  process.env.DATABASE_PATH ?? "data/rate-my-shots.db",
);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

sqlite.function(
  "slugify",
  { deterministic: true },
  (value: unknown): string | null => {
    if (value === null) return null;
    return slugify(String(value));
  },
);

const db = drizzle(sqlite);
migrate(db, { migrationsFolder: "drizzle" });
sqlite.close();

console.log("Migrations applied.");
