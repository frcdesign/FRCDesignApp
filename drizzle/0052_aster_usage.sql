CREATE TABLE `daily_article_users` (
	`day` text NOT NULL,
	`topic` text NOT NULL,
	`user_id` text NOT NULL,
	`opens` integer DEFAULT 0 NOT NULL,
	`reads` integer DEFAULT 0 NOT NULL,
	`agent_reads` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `topic`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `daily_aster_users` (
	`day` text NOT NULL,
	`action` text NOT NULL,
	`user_id` text NOT NULL,
	`times` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `action`, `user_id`)
);
