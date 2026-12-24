ALTER TABLE `featurescripts` ADD `auto_assembly` integer DEFAULT false NOT NULL;--> statement-breakpoint
-- Each feature's newest stored record already says it, so none waits for its next release.
UPDATE `featurescripts` SET `auto_assembly` = coalesce((
    SELECT json_extract(`releases`.`record`, '$.autoAssembly') FROM `releases`
    WHERE `releases`.`kind` = 'featurescript' AND `releases`.`name` = `featurescripts`.`element_id`
    ORDER BY `releases`.`stored_at` DESC LIMIT 1
), false);--> statement-breakpoint
-- The list is cached under this.
UPDATE `featurescripts_document` SET `cache_version` = `cache_version` + 1;
