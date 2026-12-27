ALTER TABLE `studio_comment_messages` ADD `extras` text;--> statement-breakpoint
ALTER TABLE `studio_comment_messages` ADD `version` integer;--> statement-breakpoint
ALTER TABLE `studio_comments` ADD `type` text DEFAULT 'change' NOT NULL;--> statement-breakpoint
ALTER TABLE `studio_versions` ADD `note` text;