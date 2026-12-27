CREATE TABLE `studio_proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`description` text NOT NULL,
	`status` text NOT NULL,
	`base` integer NOT NULL,
	`comment_id` text,
	`merged_version` integer,
	FOREIGN KEY (`id`) REFERENCES `studios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `studios` ADD `proposal_for` text REFERENCES studios(id);--> statement-breakpoint
CREATE INDEX `studios_proposal_idx` ON `studios` (`proposal_for`);