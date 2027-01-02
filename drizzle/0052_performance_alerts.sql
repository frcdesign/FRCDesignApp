CREATE TABLE `alerts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`rule` text NOT NULL,
	`subject` text NOT NULL,
	`value` real NOT NULL,
	`limit` real NOT NULL,
	`posted_value` real,
	`started_at` integer NOT NULL,
	`ended_at` integer
);
--> statement-breakpoint
CREATE INDEX `alerts_started_at_idx` ON `alerts` (`started_at`);--> statement-breakpoint
CREATE TABLE `service_costs` (
	`day` text NOT NULL,
	`service` text NOT NULL,
	`cost` real NOT NULL,
	`quantity` real NOT NULL,
	`unit` text NOT NULL,
	`period_start` text NOT NULL,
	PRIMARY KEY(`day`, `service`)
);
