CREATE TABLE `daily_assembly_check_problems` (
	`day` text NOT NULL,
	`user_id` text NOT NULL,
	`pick` text NOT NULL,
	`kind` text NOT NULL,
	`severity` text NOT NULL,
	PRIMARY KEY(`day`, `user_id`, `pick`, `kind`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_hole_metrics` (
	`day` text NOT NULL,
	`result` text NOT NULL,
	`holes` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `result`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_option_metrics` (
	`day` text NOT NULL,
	`option` text NOT NULL,
	`value` text NOT NULL,
	`runs` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `option`, `value`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_run_metrics` (
	`day` text NOT NULL,
	`pick_method` text NOT NULL,
	`sizing` text NOT NULL,
	`runs` integer DEFAULT 0 NOT NULL,
	`partial_runs` integer DEFAULT 0 NOT NULL,
	`failed_runs` integer DEFAULT 0 NOT NULL,
	`unready_runs` integer DEFAULT 0 NOT NULL,
	`inserted_parts` integer DEFAULT 0 NOT NULL,
	`fastened_parts` integer DEFAULT 0 NOT NULL,
	`replaced_screws` integer DEFAULT 0 NOT NULL,
	`warned_holes` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `pick_method`, `sizing`)
);
--> statement-breakpoint
CREATE TABLE `daily_assembly_stack_metrics` (
	`day` text NOT NULL,
	`screw_vendor` text NOT NULL,
	`screw_washer_vendor` text DEFAULT '' NOT NULL,
	`nut_vendor` text DEFAULT '' NOT NULL,
	`nut_washer_vendor` text DEFAULT '' NOT NULL,
	`screws` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `screw_vendor`, `screw_washer_vendor`, `nut_vendor`, `nut_washer_vendor`)
);
