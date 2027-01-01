CREATE TABLE `cache_versions` (
	`scope` text PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`pushed` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `cache_versions_unpushed_idx` ON `cache_versions` (`scope`) WHERE "cache_versions"."pushed" <> "cache_versions"."version";--> statement-breakpoint
-- By hand from here, as Drizzle can't say it: what Aster reads is kept for good under these versions, so each is raised
-- in the write that changes it. A later migration that rebuilds one of these tables drops its triggers, and has to make them again.
CREATE TRIGGER `designs_insert_version` AFTER INSERT ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE NEW.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `designs_update_version` AFTER UPDATE ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE NEW.`is_public` OR OLD.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `designs_delete_version` AFTER DELETE ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || OLD.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE OLD.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_insert_version` AFTER INSERT ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_update_version` AFTER UPDATE ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_delete_version` AFTER DELETE ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = OLD.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_insert_version` AFTER INSERT ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_update_version` AFTER UPDATE ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_delete_version` AFTER DELETE ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = OLD.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_insert_version` AFTER INSERT ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' FROM `designs` WHERE `id` = NEW.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_update_version` AFTER UPDATE ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' FROM `designs` WHERE `id` = NEW.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_delete_version` AFTER DELETE ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = OLD.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' FROM `designs` WHERE `id` = OLD.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_insert_version` AFTER INSERT ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`design_id`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_update_version` AFTER UPDATE ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`design_id`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_delete_version` AFTER DELETE ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = OLD.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = OLD.`design_id`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_insert_version` AFTER INSERT ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_update_version` AFTER UPDATE ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_delete_version` AFTER DELETE ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = OLD.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = OLD.`comment_id`)), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_insert_version` AFTER INSERT ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki') FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_update_version` AFTER UPDATE ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki') FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_delete_version` AFTER DELETE ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki') FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = OLD.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_insert_version` AFTER INSERT ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_update_version` AFTER UPDATE ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_delete_version` AFTER DELETE ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || OLD.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_insert_version` AFTER INSERT ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`topic`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_update_version` AFTER UPDATE ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`topic`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_delete_version` AFTER DELETE ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = OLD.`topic`), 'wiki') WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_insert_version` AFTER INSERT ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'wiki' WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_update_version` AFTER UPDATE ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'wiki' WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_delete_version` AFTER DELETE ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'wiki' WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_insert_version` AFTER INSERT ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_update_version` AFTER UPDATE ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_delete_version` AFTER DELETE ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || OLD.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_insert_version` AFTER INSERT ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_update_version` AFTER UPDATE ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_delete_version` AFTER DELETE ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || OLD.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_insert_version` AFTER INSERT ON `team_members` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'user:' || NEW.`user_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_update_version` AFTER UPDATE OF `role` ON `team_members` WHEN NEW.`role` <> OLD.`role` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'user:' || NEW.`user_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_delete_version` AFTER DELETE ON `team_members` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || OLD.`team_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'user:' || OLD.`user_id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `teams_update_version` AFTER UPDATE ON `teams` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || NEW.`id` WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE EXISTS (SELECT 1 FROM `designs` WHERE `team_id` = NEW.`id` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `first_teams_insert_version` AFTER INSERT ON `first_teams` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `id` FROM `teams` WHERE `program` = NEW.`program` AND `number` = NEW.`number` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE EXISTS (SELECT 1 FROM `teams` JOIN `designs` ON `designs`.`team_id` = `teams`.`id` WHERE `program` = NEW.`program` AND `number` = NEW.`number` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
--> statement-breakpoint
CREATE TRIGGER `first_teams_update_version` AFTER UPDATE ON `first_teams` WHEN NEW.`name` IS NOT OLD.`name` OR NEW.`city` IS NOT OLD.`city` OR NEW.`state_province` IS NOT OLD.`state_province` OR NEW.`country` IS NOT OLD.`country` BEGIN
	INSERT INTO `cache_versions` (`scope`) SELECT 'team:' || `id` FROM `teams` WHERE `program` = NEW.`program` AND `number` = NEW.`number` ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
	INSERT INTO `cache_versions` (`scope`) SELECT 'shared' WHERE EXISTS (SELECT 1 FROM `teams` JOIN `designs` ON `designs`.`team_id` = `teams`.`id` WHERE `program` = NEW.`program` AND `number` = NEW.`number` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = `version` + 1;
END;
