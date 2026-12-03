CREATE TABLE `release_studios` (
	`set` text NOT NULL,
	`track` text NOT NULL,
	`studio_key` text NOT NULL,
	`studio` text NOT NULL,
	PRIMARY KEY(`set`, `track`, `studio_key`)
);
--> statement-breakpoint
CREATE TABLE `releases` (
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`track` text NOT NULL,
	`frontend` text,
	`record` text NOT NULL,
	`stored_at` integer NOT NULL,
	PRIMARY KEY(`kind`, `name`, `track`)
);
--> statement-breakpoint
CREATE INDEX `releases_frontend_idx` ON `releases` (`frontend`);--> statement-breakpoint
ALTER TABLE `insertables` ADD `part_set` text;--> statement-breakpoint
ALTER TABLE `insertables` ADD `studio_key` text;--> statement-breakpoint
CREATE UNIQUE INDEX `insertables_group_id_part_set_studio_key_unique` ON `insertables` (`group_id`,`part_set`,`studio_key`);--> statement-breakpoint
-- Each generated insertable's set and studio, from the manifest its group last loaded
UPDATE `insertables` SET
	`part_set` = (
		SELECT `gs`.`set` FROM `generated_sets` `gs`, json_each(`gs`.`features`) `f`
		WHERE `gs`.`group_id` = `insertables`.`group_id`
			AND json_extract(`f`.`value`, '$.elementId') = `insertables`.`element_id`
	),
	`studio_key` = (
		SELECT `f`.`key` FROM `generated_sets` `gs`, json_each(`gs`.`features`) `f`
		WHERE `gs`.`group_id` = `insertables`.`group_id`
			AND json_extract(`f`.`value`, '$.elementId') = `insertables`.`element_id`
	)
WHERE `is_generated` = 1;--> statement-breakpoint
ALTER TABLE `insertables` DROP COLUMN `is_generated`;
