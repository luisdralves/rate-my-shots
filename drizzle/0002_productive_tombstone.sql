-- NOTE: This migration depends on a `slugify(text)` SQL function that is
-- registered by `scripts/migrate.ts`. Running it via `drizzle-kit migrate`
-- or any path that does not go through that script will fail with
-- "no such function: slugify".
CREATE TABLE `lenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`display_name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lenses_slug_unique` ON `lenses` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `lenses_display_name_unique` ON `lenses` (`display_name`);--> statement-breakpoint
INSERT INTO `lenses` (`slug`, `display_name`)
SELECT
  CASE WHEN rn = 1 THEN base_slug ELSE base_slug || '-' || rn END AS slug,
  display_name
FROM (
  SELECT
    display_name,
    slugify(display_name) AS base_slug,
    ROW_NUMBER() OVER (PARTITION BY slugify(display_name) ORDER BY display_name) AS rn
  FROM (
    SELECT DISTINCT lens_model AS display_name FROM `assets` WHERE lens_model IS NOT NULL
    UNION
    SELECT DISTINCT lens_model AS display_name FROM `lens_portraits`
  )
);--> statement-breakpoint
ALTER TABLE `assets` ADD `lens_id` integer REFERENCES lenses(id);--> statement-breakpoint
UPDATE `assets` SET `lens_id` = (SELECT `id` FROM `lenses` WHERE `display_name` = `assets`.`lens_model`) WHERE `lens_model` IS NOT NULL;--> statement-breakpoint
ALTER TABLE `assets` DROP COLUMN `lens_model`;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_lens_portraits` (
	`lens_id` integer PRIMARY KEY NOT NULL,
	`asset_id` text NOT NULL,
	FOREIGN KEY (`lens_id`) REFERENCES `lenses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_lens_portraits` (`lens_id`, `asset_id`)
SELECT `lenses`.`id`, `lens_portraits`.`asset_id`
FROM `lens_portraits`
JOIN `lenses` ON `lenses`.`display_name` = `lens_portraits`.`lens_model`;--> statement-breakpoint
DROP TABLE `lens_portraits`;--> statement-breakpoint
ALTER TABLE `__new_lens_portraits` RENAME TO `lens_portraits`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
