CREATE TABLE `improvement_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`improvement_id` int NOT NULL,
	`log_type` varchar(20) NOT NULL,
	`message` text NOT NULL,
	`details` json,
	`step` varchar(100),
	`file_affected` varchar(500),
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `improvement_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `system_improvements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`creator_id` varchar(255) NOT NULL,
	`command` text NOT NULL,
	`interpretation` text,
	`execution_plan` json,
	`status` varchar(50) NOT NULL DEFAULT 'pending',
	`priority` varchar(20) DEFAULT 'medium',
	`category` varchar(50),
	`estimated_time` int,
	`actual_time` int,
	`files_affected` json,
	`changes_applied` json,
	`rollback_data` json,
	`success` int DEFAULT 0,
	`error_message` text,
	`requires_approval` int DEFAULT 1,
	`approved_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`started_at` timestamp,
	`completed_at` timestamp,
	CONSTRAINT `system_improvements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `improvement_logs_improvement_id_idx` ON `improvement_logs` (`improvement_id`);--> statement-breakpoint
CREATE INDEX `improvement_logs_log_type_idx` ON `improvement_logs` (`log_type`);--> statement-breakpoint
CREATE INDEX `system_improvements_creator_id_idx` ON `system_improvements` (`creator_id`);--> statement-breakpoint
CREATE INDEX `system_improvements_status_idx` ON `system_improvements` (`status`);--> statement-breakpoint
CREATE INDEX `system_improvements_category_idx` ON `system_improvements` (`category`);