CREATE TABLE `bursts` (
	`id` text PRIMARY KEY NOT NULL,
	`n` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vaults` (
	`token` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`sealed` text NOT NULL,
	`updated` integer NOT NULL
);
