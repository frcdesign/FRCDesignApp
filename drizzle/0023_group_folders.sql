ALTER TABLE `groups` ADD `show_folders` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `groups` ADD `folders_loaded` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `insertables` ADD `folder` text;