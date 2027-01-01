-- All by hand, as Drizzle can't say it. Each version becomes the time, or one past the last if that's later, so that none
-- comes up again after a database is restored: browsers keep what they read under one for a year.
DROP TRIGGER `designs_insert_version`;
--> statement-breakpoint
DROP TRIGGER `designs_update_version`;
--> statement-breakpoint
DROP TRIGGER `designs_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_proposals_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_proposals_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_proposals_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_versions_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_versions_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_versions_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_records_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_records_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_records_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_comments_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_comments_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_comments_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_comment_messages_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_comment_messages_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_comment_messages_delete_version`;
--> statement-breakpoint
DROP TRIGGER `design_commenters_insert_version`;
--> statement-breakpoint
DROP TRIGGER `design_commenters_update_version`;
--> statement-breakpoint
DROP TRIGGER `design_commenters_delete_version`;
--> statement-breakpoint
DROP TRIGGER `team_articles_insert_version`;
--> statement-breakpoint
DROP TRIGGER `team_articles_update_version`;
--> statement-breakpoint
DROP TRIGGER `team_articles_delete_version`;
--> statement-breakpoint
DROP TRIGGER `article_versions_insert_version`;
--> statement-breakpoint
DROP TRIGGER `article_versions_update_version`;
--> statement-breakpoint
DROP TRIGGER `article_versions_delete_version`;
--> statement-breakpoint
DROP TRIGGER `article_marks_insert_version`;
--> statement-breakpoint
DROP TRIGGER `article_marks_update_version`;
--> statement-breakpoint
DROP TRIGGER `article_marks_delete_version`;
--> statement-breakpoint
DROP TRIGGER `team_setups_insert_version`;
--> statement-breakpoint
DROP TRIGGER `team_setups_update_version`;
--> statement-breakpoint
DROP TRIGGER `team_setups_delete_version`;
--> statement-breakpoint
DROP TRIGGER `team_references_insert_version`;
--> statement-breakpoint
DROP TRIGGER `team_references_update_version`;
--> statement-breakpoint
DROP TRIGGER `team_references_delete_version`;
--> statement-breakpoint
DROP TRIGGER `team_members_insert_version`;
--> statement-breakpoint
DROP TRIGGER `team_members_update_version`;
--> statement-breakpoint
DROP TRIGGER `team_members_delete_version`;
--> statement-breakpoint
DROP TRIGGER `teams_update_version`;
--> statement-breakpoint
DROP TRIGGER `first_teams_insert_version`;
--> statement-breakpoint
DROP TRIGGER `first_teams_update_version`;
--> statement-breakpoint
CREATE TRIGGER `designs_insert_version` AFTER INSERT ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE NEW.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `designs_update_version` AFTER UPDATE ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE NEW.`is_public` OR OLD.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `designs_delete_version` AFTER DELETE ON `designs` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE OLD.`is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_insert_version` AFTER INSERT ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_update_version` AFTER UPDATE ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_proposals_delete_version` AFTER DELETE ON `design_proposals` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = OLD.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_insert_version` AFTER INSERT ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_update_version` AFTER UPDATE ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_versions_delete_version` AFTER DELETE ON `design_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = OLD.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_insert_version` AFTER INSERT ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_update_version` AFTER UPDATE ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = NEW.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_records_delete_version` AFTER DELETE ON `design_records` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = OLD.`design_id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `designs` WHERE `id` = OLD.`design_id` AND `is_public` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_insert_version` AFTER INSERT ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_update_version` AFTER UPDATE ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = NEW.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comments_delete_version` AFTER DELETE ON `design_comments` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = OLD.`design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = OLD.`design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_insert_version` AFTER INSERT ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_update_version` AFTER UPDATE ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = NEW.`comment_id`)), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_comment_messages_delete_version` AFTER DELETE ON `design_comment_messages` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = OLD.`comment_id`)), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = (SELECT `design_id` FROM `design_comments` WHERE `id` = OLD.`comment_id`)), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_insert_version` AFTER INSERT ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_update_version` AFTER UPDATE ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = NEW.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `design_commenters_delete_version` AFTER DELETE ON `design_commenters` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT DISTINCT coalesce((SELECT 'team:' || `team_id` FROM `designs` WHERE `id` = `design_id`), (SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = `design_id`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `design_comments` WHERE `id` IN (SELECT `comment_id` FROM `design_comment_messages` WHERE `user_id` = OLD.`user_id`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_insert_version` AFTER INSERT ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_update_version` AFTER UPDATE ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_articles_delete_version` AFTER DELETE ON `team_articles` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_insert_version` AFTER INSERT ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`topic`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_update_version` AFTER UPDATE ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = NEW.`topic`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_versions_delete_version` AFTER DELETE ON `article_versions` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT coalesce((SELECT 'team:' || `team_id` FROM `team_articles` WHERE `id` = OLD.`topic`), 'wiki'), CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_insert_version` AFTER INSERT ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'wiki', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_update_version` AFTER UPDATE ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'wiki', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `article_marks_delete_version` AFTER DELETE ON `article_marks` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'wiki', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_insert_version` AFTER INSERT ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_update_version` AFTER UPDATE ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_setups_delete_version` AFTER DELETE ON `team_setups` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_insert_version` AFTER INSERT ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_update_version` AFTER UPDATE ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_references_delete_version` AFTER DELETE ON `team_references` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_insert_version` AFTER INSERT ON `team_members` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'user:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_update_version` AFTER UPDATE OF `role` ON `team_members` WHEN NEW.`role` <> OLD.`role` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'user:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_members_delete_version` AFTER DELETE ON `team_members` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'user:' || OLD.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `teams_update_version` AFTER UPDATE ON `teams` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE EXISTS (SELECT 1 FROM `designs` WHERE `team_id` = NEW.`id` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `first_teams_insert_version` AFTER INSERT ON `first_teams` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `teams` WHERE `program` = NEW.`program` AND `number` = NEW.`number` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE EXISTS (SELECT 1 FROM `teams` JOIN `designs` ON `designs`.`team_id` = `teams`.`id` WHERE `program` = NEW.`program` AND `number` = NEW.`number` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `first_teams_update_version` AFTER UPDATE ON `first_teams` WHEN NEW.`name` IS NOT OLD.`name` OR NEW.`city` IS NOT OLD.`city` OR NEW.`state_province` IS NOT OLD.`state_province` OR NEW.`country` IS NOT OLD.`country` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `teams` WHERE `program` = NEW.`program` AND `number` = NEW.`number` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'shared', CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE EXISTS (SELECT 1 FROM `teams` JOIN `designs` ON `designs`.`team_id` = `teams`.`id` WHERE `program` = NEW.`program` AND `number` = NEW.`number` AND `is_public`) ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
-- What the panel reads
CREATE TRIGGER `saved_parts_insert_version` AFTER INSERT ON `saved_parts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'saved:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `saved_parts_update_version` AFTER UPDATE ON `saved_parts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'saved:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `saved_parts_delete_version` AFTER DELETE ON `saved_parts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'saved:' || OLD.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `recent_inserts_insert_version` AFTER INSERT ON `recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'recents:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `recent_inserts_update_version` AFTER UPDATE ON `recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'recents:' || NEW.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `recent_inserts_delete_version` AFTER DELETE ON `recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'recents:' || OLD.`user_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_favorites_insert_version` AFTER INSERT ON `team_favorites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-saved:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_favorites_update_version` AFTER UPDATE ON `team_favorites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-saved:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_favorites_delete_version` AFTER DELETE ON `team_favorites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-saved:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_recent_inserts_insert_version` AFTER INSERT ON `team_recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-recents:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_recent_inserts_update_version` AFTER UPDATE ON `team_recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-recents:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_recent_inserts_delete_version` AFTER DELETE ON `team_recent_inserts` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team-recents:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invited_members_insert_version` AFTER INSERT ON `team_invited_members` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invited_members_update_version` AFTER UPDATE ON `team_invited_members` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invited_members_delete_version` AFTER DELETE ON `team_invited_members` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invites_insert_version` AFTER INSERT ON `team_invites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invites_update_version` AFTER UPDATE ON `team_invites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || NEW.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `team_invites_delete_version` AFTER DELETE ON `team_invites` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || OLD.`team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE true ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
--> statement-breakpoint
CREATE TRIGGER `accounts_update_version` AFTER UPDATE OF `name` ON `accounts` WHEN NEW.`name` IS NOT OLD.`name` BEGIN
	INSERT INTO `cache_versions` (`scope`, `version`) SELECT 'team:' || `team_id`, CAST(unixepoch('subsec') * 1000 AS INTEGER) FROM `team_invited_members` WHERE `user_id` = NEW.`id` ON CONFLICT (`scope`) DO UPDATE SET `version` = max(`version` + 1, excluded.`version`);
END;
