import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const lenses = sqliteTable("lenses", {
  id: integer().primaryKey({ autoIncrement: true }),
  slug: text().notNull().unique(),
  displayName: text("display_name").notNull().unique(),
});

export const assets = sqliteTable("assets", {
  id: text().primaryKey(),
  eloProvisional: real("elo_provisional").notNull().default(1500),
  eloVerified: real("elo_verified").notNull().default(1500),
  matchesProvisional: integer("matches_provisional").notNull().default(0),
  matchesVerified: integer("matches_verified").notNull().default(0),
  winsProvisional: integer("wins_provisional").notNull().default(0),
  winsVerified: integer("wins_verified").notNull().default(0),
  thumbhash: text(),
  lensId: integer("lens_id").references(() => lenses.id),
  focalLength: real("focal_length"),
  fNumber: real("f_number"),
  exposureTime: real("exposure_time"),
  iso: integer(),
  width: integer().notNull(),
  height: integer().notNull(),
  aspectRatio: real("aspect_ratio").notNull(),
  originalFileName: text("original_file_name"),
  takenAt: text("taken_at"),
  active: integer({ mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const pairings = sqliteTable("pairings", {
  uuid: text().primaryKey(),
  assetAId: text("asset_a_id")
    .notNull()
    .references(() => assets.id),
  assetBId: text("asset_b_id")
    .notNull()
    .references(() => assets.id),
  voterIp: text("voter_ip").notNull(),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  expiresAt: text("expires_at").notNull(),
  votedAt: text("voted_at"),
});

export const matches = sqliteTable("matches", {
  id: integer().primaryKey({ autoIncrement: true }),
  pairingUuid: text("pairing_uuid")
    .notNull()
    .references(() => pairings.uuid),
  winnerId: text("winner_id")
    .notNull()
    .references(() => assets.id),
  loserId: text("loser_id")
    .notNull()
    .references(() => assets.id),
  winnerEloBefore: real("winner_elo_before").notNull(),
  loserEloBefore: real("loser_elo_before").notNull(),
  verified: integer({ mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const lensPortraits = sqliteTable("lens_portraits", {
  lensId: integer("lens_id")
    .primaryKey()
    .references(() => lenses.id),
  assetId: text("asset_id").notNull(),
});

export const meta = sqliteTable("meta", {
  id: text().primaryKey().default("singleton"),
  starShiftAt: text("star_shift_at"),
});

export const eloHistory = sqliteTable("elo_history", {
  id: integer().primaryKey({ autoIncrement: true }),
  assetId: text("asset_id")
    .notNull()
    .references(() => assets.id),
  elo: real().notNull(),
  eloType: text("elo_type", { enum: ["provisional", "verified"] }).notNull(),
  matchId: integer("match_id")
    .notNull()
    .references(() => matches.id),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});
