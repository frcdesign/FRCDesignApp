CREATE TABLE `design_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`request` text NOT NULL,
	`beat_at` integer,
	`tries` integer DEFAULT 0 NOT NULL,
	`answer` text,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `design_jobs_design_idx` ON `design_jobs` (`design_id`,`user_id`);