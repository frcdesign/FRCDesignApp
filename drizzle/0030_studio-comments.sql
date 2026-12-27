CREATE TABLE `studio_comment_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`comment_id` text NOT NULL,
	`by` text NOT NULL,
	`user_id` text NOT NULL,
	`at` integer NOT NULL,
	`text` text NOT NULL,
	FOREIGN KEY (`comment_id`) REFERENCES `studio_comments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `studio_comment_messages_comment_idx` ON `studio_comment_messages` (`comment_id`);--> statement-breakpoint
CREATE TABLE `studio_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`studio_id` text NOT NULL,
	`file` text NOT NULL,
	`status` text NOT NULL,
	`about` text NOT NULL,
	`has_picture` integer NOT NULL,
	FOREIGN KEY (`studio_id`) REFERENCES `studios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `studio_comments_studio_idx` ON `studio_comments` (`studio_id`);--> statement-breakpoint
CREATE TABLE `agent_keys` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`key_hash` text NOT NULL,
	`name` text NOT NULL,
	`last_used_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agent_keys_hash_idx` ON `agent_keys` (`key_hash`);--> statement-breakpoint
CREATE INDEX `agent_keys_user_idx` ON `agent_keys` (`user_id`);