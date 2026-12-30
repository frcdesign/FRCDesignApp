CREATE TABLE `design_methods` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`topic` text NOT NULL,
	`title` text NOT NULL,
	`works` text NOT NULL,
	`change` text NOT NULL,
	`url` text,
	`file` text,
	`picture` text,
	`written_by` text NOT NULL,
	`written_at` integer NOT NULL,
	`approved_by` text,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `design_methods_design_idx` ON `design_methods` (`design_id`);--> statement-breakpoint
CREATE INDEX `design_methods_topic_idx` ON `design_methods` (`topic`);--> statement-breakpoint
CREATE TABLE `design_records` (
	`design_id` text PRIMARY KEY NOT NULL,
	`season` integer NOT NULL,
	`built_by` integer,
	`results` text,
	`cad_url` text,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
