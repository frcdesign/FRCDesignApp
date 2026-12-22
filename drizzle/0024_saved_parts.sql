-- Built new rather than renamed: the rebuild that drops the unique index also
-- fills `name`, from the part each favorite was of. Nothing references this
-- table, and D1 ignores `PRAGMA foreign_keys` inside a migration, so the
-- generated pragmas are dropped.
CREATE TABLE `saved_parts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`library_id` text NOT NULL,
	`insertable_id` text NOT NULL,
	`name` text NOT NULL,
	`selection` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`library_id`) REFERENCES `libraries`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`insertable_id`) REFERENCES `insertables`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `saved_parts`("id", "user_id", "library_id", "insertable_id", "name", "selection", "sort_order", "created_at")
SELECT `favorites`.`id`, `favorites`.`user_id`, `favorites`.`library_id`, `favorites`.`insertable_id`, `insertables`.`name`, `favorites`.`default_selection`, `favorites`.`sort_order`, `favorites`.`created_at`
FROM `favorites` INNER JOIN `insertables` ON `insertables`.`id` = `favorites`.`insertable_id`;--> statement-breakpoint
DROP TABLE `favorites`;--> statement-breakpoint
CREATE INDEX `saved_parts_user_library_idx` ON `saved_parts` (`user_id`,`library_id`);--> statement-breakpoint
CREATE INDEX `saved_parts_insertable_idx` ON `saved_parts` (`insertable_id`);
