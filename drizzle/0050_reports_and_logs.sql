CREATE TABLE `reports` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`id` text NOT NULL,
	`topic` text NOT NULL,
	`category` text NOT NULL,
	`source` text NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`details` text NOT NULL,
	`created_at` integer NOT NULL,
	`times` integer DEFAULT 1 NOT NULL,
	`last_sent_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reports_id_unique` ON `reports` (`id`);--> statement-breakpoint
CREATE INDEX `reports_topic_idx` ON `reports` (`topic`);--> statement-breakpoint
CREATE TABLE `log_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`level` text NOT NULL,
	`message` text NOT NULL,
	`detail` text,
	`source` text
);
--> statement-breakpoint
CREATE INDEX `log_lines_at_idx` ON `log_lines` (`at`);