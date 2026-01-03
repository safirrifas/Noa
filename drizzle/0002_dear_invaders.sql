CREATE TABLE `imageRecognitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int,
	`userId` int NOT NULL,
	`imageUrl` text NOT NULL,
	`imageKey` varchar(500) NOT NULL,
	`fileName` varchar(255),
	`description` text,
	`extractedText` text,
	`labels` json,
	`metadata` json,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `imageRecognitions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `voiceRecognitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int,
	`userId` int NOT NULL,
	`audioUrl` text NOT NULL,
	`audioKey` varchar(500) NOT NULL,
	`fileName` varchar(255),
	`transcription` text,
	`language` varchar(10),
	`duration` int,
	`metadata` json,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `voiceRecognitions_id` PRIMARY KEY(`id`)
);
