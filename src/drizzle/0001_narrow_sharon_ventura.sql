CREATE TABLE `photos` (
	`id` text PRIMARY KEY NOT NULL,
	`destination_slug` text NOT NULL,
	`description` text,
	`alt_description` text,
	`photographer_name` text NOT NULL,
	`photographer_url` text NOT NULL,
	`unsplash_url` text NOT NULL,
	`location_name` text,
	`location_country` text,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`color` text NOT NULL,
	`blur_hash` text,
	`likes` integer NOT NULL,
	`downloads` integer NOT NULL,
	`r2_key` text NOT NULL,
	`query` text NOT NULL,
	`fetched_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `photos_slug_fetched_idx` ON `photos` (`destination_slug`,`fetched_at`);