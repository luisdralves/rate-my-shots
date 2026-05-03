CREATE TABLE `assets` (
	`id` text PRIMARY KEY NOT NULL,
	`elo_provisional` real DEFAULT 1500 NOT NULL,
	`elo_verified` real DEFAULT 1500 NOT NULL,
	`matches_provisional` integer DEFAULT 0 NOT NULL,
	`matches_verified` integer DEFAULT 0 NOT NULL,
	`wins_provisional` integer DEFAULT 0 NOT NULL,
	`wins_verified` integer DEFAULT 0 NOT NULL,
	`thumbhash` text,
	`lens_model` text,
	`focal_length` real,
	`f_number` real,
	`exposure_time` real,
	`iso` integer,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`aspect_ratio` real NOT NULL,
	`original_file_name` text,
	`taken_at` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `elo_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`asset_id` text NOT NULL,
	`elo` real NOT NULL,
	`elo_type` text NOT NULL,
	`match_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `lens_portraits` (
	`lens_model` text PRIMARY KEY NOT NULL,
	`asset_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `matches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pairing_uuid` text NOT NULL,
	`winner_id` text NOT NULL,
	`loser_id` text NOT NULL,
	`winner_elo_before` real NOT NULL,
	`loser_elo_before` real NOT NULL,
	`verified` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`pairing_uuid`) REFERENCES `pairings`(`uuid`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`winner_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`loser_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `pairings` (
	`uuid` text PRIMARY KEY NOT NULL,
	`asset_a_id` text NOT NULL,
	`asset_b_id` text NOT NULL,
	`voter_ip` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`voted_at` text,
	FOREIGN KEY (`asset_a_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_b_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action
);
