CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('diagnostic_critical','seo_change','project_inactive','system') NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`relatedType` enum('project','diagnostic','seo','none'),
	`relatedId` int,
	`isRead` enum('yes','no') NOT NULL DEFAULT 'no',
	`isResolved` enum('yes','no') NOT NULL DEFAULT 'no',
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`readAt` timestamp,
	`resolvedAt` timestamp,
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
