CREATE TABLE `activity_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`resourceType` enum('project','diagnostic','seo','template','automation') NOT NULL,
	`resourceId` int NOT NULL,
	`action` enum('access','create','edit','delete','share','comment','favorite') NOT NULL,
	`metadata` text,
	`ipAddress` varchar(45),
	`userAgent` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `user_idx` ON `activity_logs` (`userId`);--> statement-breakpoint
CREATE INDEX `resource_idx` ON `activity_logs` (`resourceType`,`resourceId`);--> statement-breakpoint
CREATE INDEX `action_idx` ON `activity_logs` (`action`);--> statement-breakpoint
CREATE INDEX `created_at_idx` ON `activity_logs` (`createdAt`);