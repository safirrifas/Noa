CREATE TABLE `custom_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`category` enum('code','config','document','api') NOT NULL,
	`language` varchar(50),
	`template` text NOT NULL,
	`variables` text,
	`conditions` text,
	`is_public` int NOT NULL DEFAULT 0,
	`user_id` int NOT NULL,
	`usage_count` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `custom_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sentiment_analyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`project_id` int NOT NULL,
	`source_type` enum('extraction','transcription','text') NOT NULL,
	`source_id` int,
	`content` text NOT NULL,
	`sentiment` enum('positive','negative','neutral','mixed') NOT NULL,
	`confidence` int NOT NULL,
	`emotions` text,
	`keywords` text,
	`user_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sentiment_analyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `web_automations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`project_id` int NOT NULL,
	`integration_id` int,
	`name` varchar(255) NOT NULL,
	`url` text NOT NULL,
	`actions` text NOT NULL,
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`result` text,
	`error` text,
	`user_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`completed_at` timestamp,
	CONSTRAINT `web_automations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `web_integrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`project_id` int NOT NULL,
	`platform` enum('wordpress','prestashop','custom') NOT NULL,
	`name` varchar(255) NOT NULL,
	`url` text NOT NULL,
	`credentials` text,
	`status` enum('active','inactive','error') NOT NULL DEFAULT 'active',
	`last_sync` timestamp,
	`config` text,
	`user_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `web_integrations_id` PRIMARY KEY(`id`)
);
