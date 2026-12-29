ALTER TABLE `studios` RENAME TO `designs`;--> statement-breakpoint
ALTER TABLE `studio_versions` RENAME TO `design_versions`;--> statement-breakpoint
ALTER TABLE `studio_proposals` RENAME TO `design_proposals`;--> statement-breakpoint
ALTER TABLE `studio_comments` RENAME TO `design_comments`;--> statement-breakpoint
ALTER TABLE `studio_comment_messages` RENAME TO `design_comment_messages`;--> statement-breakpoint
ALTER TABLE `studio_commenters` RENAME TO `design_commenters`;--> statement-breakpoint
ALTER TABLE `design_versions` RENAME COLUMN `studio_id` TO `design_id`;--> statement-breakpoint
ALTER TABLE `design_comments` RENAME COLUMN `studio_id` TO `design_id`;--> statement-breakpoint
DROP INDEX `studios_team_idx`;--> statement-breakpoint
DROP INDEX `studios_public_idx`;--> statement-breakpoint
DROP INDEX `studios_proposal_idx`;--> statement-breakpoint
DROP INDEX `studios_upload_key_idx`;--> statement-breakpoint
DROP INDEX `studio_comments_studio_idx`;--> statement-breakpoint
DROP INDEX `studio_comment_messages_comment_idx`;--> statement-breakpoint
CREATE INDEX `designs_team_idx` ON `designs` (`team_id`);--> statement-breakpoint
CREATE INDEX `designs_public_idx` ON `designs` (`is_public`,`published_at`);--> statement-breakpoint
CREATE INDEX `designs_proposal_idx` ON `designs` (`proposal_for`);--> statement-breakpoint
CREATE UNIQUE INDEX `designs_upload_key_idx` ON `designs` (`upload_key_hash`);--> statement-breakpoint
CREATE INDEX `design_comments_design_idx` ON `design_comments` (`design_id`);--> statement-breakpoint
CREATE INDEX `design_comment_messages_comment_idx` ON `design_comment_messages` (`comment_id`);--> statement-breakpoint
UPDATE `daily_feature_users` SET `feature` = 'aster' WHERE `feature` = 'studio';
