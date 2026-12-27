CREATE TABLE `studio_versions` (
	`studio_id` text NOT NULL,
	`number` integer NOT NULL,
	`name` text,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`manifest` text NOT NULL,
	`source` text,
	`files` text NOT NULL,
	PRIMARY KEY(`studio_id`, `number`),
	FOREIGN KEY (`studio_id`) REFERENCES `studios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
-- What's published already is version 1, without the files it was designed in.
INSERT INTO `studio_versions` (`studio_id`, `number`, `created_by`, `created_at`, `manifest`, `files`)
SELECT `id`, 1, `upload_key_by`, `published_at`, `manifest`, (
	SELECT json_group_array(DISTINCT `value`) FROM json_tree(`studios`.`manifest`)
	WHERE `type` = 'text' AND length(`value`) = 64 AND `value` NOT GLOB '*[^0-9a-f]*'
)
FROM `studios` WHERE `manifest` IS NOT NULL AND `published_at` IS NOT NULL;--> statement-breakpoint
-- No comments to keep: hosted robots aren't released yet.
DELETE FROM `studio_comments`;--> statement-breakpoint
CREATE TABLE `__new_studio_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`studio_id` text NOT NULL,
	`file` text NOT NULL,
	`status` text NOT NULL,
	`about` text NOT NULL,
	`has_picture` integer NOT NULL
);
--> statement-breakpoint
DROP TABLE `studio_comments`;--> statement-breakpoint
ALTER TABLE `__new_studio_comments` RENAME TO `studio_comments`;--> statement-breakpoint
CREATE INDEX `studio_comments_studio_idx` ON `studio_comments` (`studio_id`);
