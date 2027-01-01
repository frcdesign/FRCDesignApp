CREATE TABLE `article_marks` (
	`topic` text NOT NULL,
	`target` text NOT NULL,
	`mark` text NOT NULL,
	`seen` text NOT NULL,
	`marked_by` text NOT NULL,
	`marked_at` integer NOT NULL,
	PRIMARY KEY(`topic`, `target`)
);
