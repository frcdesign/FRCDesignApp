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
ALTER TABLE `insertables` DROP COLUMN `is_generated`;--> statement-breakpoint
ALTER TABLE `featurescripts` ADD `source_document_id` text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `featurescripts` ADD `source_version_id` text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `featurescripts` ADD `source_element_id` text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `featurescripts` ADD `icon_hash` text;--> statement-breakpoint
-- Every loaded feature is added from the frontend version it was loaded from. Icons are fetched again by the next load, under their hash
UPDATE `featurescripts` SET
	`source_document_id` = COALESCE((SELECT `document_id` FROM `featurescripts_document`), ''),
	`source_version_id` = COALESCE((SELECT `version_id` FROM `featurescripts_document`), ''),
	`source_element_id` = `element_id`;--> statement-breakpoint
ALTER TABLE `featurescripts` DROP COLUMN `icon_element_id`;--> statement-breakpoint
ALTER TABLE `featurescripts` DROP COLUMN `icon_microversion_id`;--> statement-breakpoint
ALTER TABLE `featurescripts_document` DROP COLUMN `version_id`;--> statement-breakpoint
ALTER TABLE `groups` ADD `is_contributor` integer DEFAULT false NOT NULL;