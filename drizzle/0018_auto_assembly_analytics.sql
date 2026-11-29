CREATE TABLE `daily_assembly_hole_metrics` (
	`day` text NOT NULL,
	`result` text NOT NULL,
	`holes` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `result`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_part_metrics` (
	`day` text NOT NULL,
	`role` text NOT NULL,
	`vendor` text NOT NULL,
	`size` text NOT NULL,
	`variant` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `role`, `vendor`, `size`, `variant`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_run_metrics` (
	`day` text NOT NULL,
	`pick_method` text NOT NULL,
	`sizing` text NOT NULL,
	`runs` integer DEFAULT 0 NOT NULL,
	`partial_runs` integer DEFAULT 0 NOT NULL,
	`failed_runs` integer DEFAULT 0 NOT NULL,
	`flipped_runs` integer DEFAULT 0 NOT NULL,
	`inserted_parts` integer DEFAULT 0 NOT NULL,
	`fastened_parts` integer DEFAULT 0 NOT NULL,
	`replaced_screws` integer DEFAULT 0 NOT NULL,
	`warned_holes` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `pick_method`, `sizing`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_stack_metrics` (
	`day` text NOT NULL,
	`stack` text NOT NULL,
	`screws` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `stack`)
);
