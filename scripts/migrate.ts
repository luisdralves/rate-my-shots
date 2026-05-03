import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const sqlite = new Database(
  process.env.DATABASE_PATH ?? "data/rate-my-shots.db",
);
sqlite.exec("PRAGMA journal_mode = WAL");
sqlite.exec("PRAGMA foreign_keys = ON");

const db = drizzle(sqlite);
migrate(db, { migrationsFolder: "drizzle" });
sqlite.close();

console.log("Migrations applied.");
