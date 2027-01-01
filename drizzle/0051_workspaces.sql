ALTER TABLE `teams` ADD `protects_robots` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `design_proposals` ADD `start` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
-- By hand from here: versions and workspaces say who made them, by the name kept with their comments.
CREATE TRIGGER `design_commenters_insert_author_version` AFTER INSERT ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT DISTINCT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `created_by` = NEW.`user_id` OR `id` IN (SELECT `design_id` FROM `design_versions` WHERE `created_by` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_update_author_version` AFTER UPDATE ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT DISTINCT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `created_by` = NEW.`user_id` OR `id` IN (SELECT `design_id` FROM `design_versions` WHERE `created_by` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
