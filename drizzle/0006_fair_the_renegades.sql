CREATE TABLE `diagnostics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`diagnosticType` enum('system','web','app','hardware') NOT NULL,
	`target` text NOT NULL,
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`results` text,
	`metrics` text,
	`issues` text,
	`recommendations` text,
	`score` int,
	`error` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `diagnostics_id` PRIMARY KEY(`id`)
);
