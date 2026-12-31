CREATE TABLE `article_versions` (
	`topic` text NOT NULL,
	`number` integer NOT NULL,
	`article` text NOT NULL,
	`note` text,
	`comment_id` text,
	`by` text,
	`created_by` text,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`topic`, `number`)
);
