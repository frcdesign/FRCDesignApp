-- drizzle-kit leaves ON DELETE out of an added column, so a replaced part would block its replacement's delete.
ALTER TABLE `insertables` ADD `replaced_by_id` text REFERENCES insertables(id) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `insertables_replaced_by_idx` ON `insertables` (`replaced_by_id`);
