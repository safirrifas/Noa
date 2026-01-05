CREATE TABLE `backlinks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`targetUrl` text NOT NULL,
	`sourceUrl` text NOT NULL,
	`sourceDomain` varchar(255),
	`anchorText` text,
	`linkType` enum('dofollow','nofollow') NOT NULL DEFAULT 'dofollow',
	`domainAuthority` int,
	`pageAuthority` int,
	`trustScore` int,
	`spamScore` int,
	`isInternal` int NOT NULL DEFAULT 0,
	`isToxic` int NOT NULL DEFAULT 0,
	`linkPosition` enum('content','footer','sidebar','navigation'),
	`firstSeen` timestamp,
	`lastSeen` timestamp,
	`status` enum('active','lost','broken') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `backlinks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `competitor_keywords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`competitorId` int NOT NULL,
	`keyword` varchar(500) NOT NULL,
	`position` int,
	`previousPosition` int,
	`searchVolume` int,
	`difficulty` int,
	`estimatedTraffic` int,
	`url` text,
	`isGap` int NOT NULL DEFAULT 0,
	`ourPosition` int,
	`opportunityScore` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `competitor_keywords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `competitors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`domain` varchar(255) NOT NULL,
	`name` varchar(255),
	`overlapScore` int,
	`commonKeywords` int,
	`marketShare` int,
	`organicTraffic` int,
	`paidTraffic` int,
	`domainAuthority` int,
	`backlinks` int,
	`referringDomains` int,
	`topKeywords` text,
	`keywordGaps` text,
	`topPages` text,
	`contentStrategy` text,
	`lastAnalyzed` timestamp,
	`status` enum('active','archived') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `competitors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `content_analyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`url` text,
	`title` text,
	`content` text NOT NULL,
	`targetKeyword` varchar(500),
	`overallScore` int,
	`keywordOptimization` int,
	`readabilityScore` int,
	`contentQuality` int,
	`wordCount` int,
	`sentenceCount` int,
	`paragraphCount` int,
	`headingCount` int,
	`imageCount` int,
	`linkCount` int,
	`keywordDensity` int,
	`keywordFrequency` int,
	`lsiKeywords` text,
	`fleschReadingEase` int,
	`avgWordsPerSentence` int,
	`avgSyllablesPerWord` int,
	`suggestions` text,
	`missingElements` text,
	`competitorComparison` text,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `content_analyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`endpoint` varchar(500) NOT NULL,
	`p256dh_key` text NOT NULL,
	`auth_key` text NOT NULL,
	`user_agent` text,
	`is_active` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`last_used_at` timestamp,
	CONSTRAINT `push_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rank_tracking` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`seoAnalysisId` int,
	`keyword` varchar(500) NOT NULL,
	`url` text,
	`position` int,
	`previousPosition` int,
	`searchEngine` enum('google','bing','yahoo') NOT NULL DEFAULT 'google',
	`location` varchar(100),
	`device` enum('desktop','mobile') NOT NULL DEFAULT 'desktop',
	`visibilityScore` int,
	`serpFeatures` text,
	`competitorPositions` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rank_tracking_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `site_audits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`url` text NOT NULL,
	`score` int,
	`crawlStatus` enum('pending','crawling','completed','failed') NOT NULL DEFAULT 'pending',
	`errors404` int DEFAULT 0,
	`errors500` int DEFAULT 0,
	`redirects301` int DEFAULT 0,
	`redirects302` int DEFAULT 0,
	`missingTitles` int DEFAULT 0,
	`duplicateTitles` int DEFAULT 0,
	`missingMetaDescriptions` int DEFAULT 0,
	`duplicateMetaDescriptions` int DEFAULT 0,
	`missingH1` int DEFAULT 0,
	`missingAltText` int DEFAULT 0,
	`loadTime` int,
	`firstContentfulPaint` int,
	`largestContentfulPaint` int,
	`cumulativeLayoutShift` int,
	`thinContent` int,
	`duplicateContent` int,
	`brokenLinks` int,
	`httpsEnabled` int DEFAULT 0,
	`mobileFriendly` int DEFAULT 0,
	`structuredDataValid` int DEFAULT 0,
	`robotsTxtValid` int DEFAULT 0,
	`sitemapValid` int DEFAULT 0,
	`issues` text,
	`recommendations` text,
	`pagesAnalyzed` int DEFAULT 0,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `site_audits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `difficulty` int;--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `ctr` int;--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `intent` enum('informational','transactional','navigational','commercial');--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `opportunity` int;--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `longTailVariants` text;--> statement-breakpoint
ALTER TABLE `seo_analyses` ADD `cluster` varchar(255);--> statement-breakpoint
ALTER TABLE `push_subscriptions` ADD CONSTRAINT `push_subscriptions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `backlinks_user_idx` ON `backlinks` (`userId`);--> statement-breakpoint
CREATE INDEX `backlinks_project_idx` ON `backlinks` (`projectId`);--> statement-breakpoint
CREATE INDEX `backlinks_target_url_idx` ON `backlinks` (`targetUrl`);--> statement-breakpoint
CREATE INDEX `backlinks_source_domain_idx` ON `backlinks` (`sourceDomain`);--> statement-breakpoint
CREATE INDEX `competitor_keywords_user_idx` ON `competitor_keywords` (`userId`);--> statement-breakpoint
CREATE INDEX `competitor_keywords_competitor_idx` ON `competitor_keywords` (`competitorId`);--> statement-breakpoint
CREATE INDEX `competitor_keywords_keyword_idx` ON `competitor_keywords` (`keyword`);--> statement-breakpoint
CREATE INDEX `competitors_user_idx` ON `competitors` (`userId`);--> statement-breakpoint
CREATE INDEX `competitors_project_idx` ON `competitors` (`projectId`);--> statement-breakpoint
CREATE INDEX `competitors_domain_idx` ON `competitors` (`domain`);--> statement-breakpoint
CREATE INDEX `content_analyses_user_idx` ON `content_analyses` (`userId`);--> statement-breakpoint
CREATE INDEX `content_analyses_project_idx` ON `content_analyses` (`projectId`);--> statement-breakpoint
CREATE INDEX `content_analyses_created_at_idx` ON `content_analyses` (`createdAt`);--> statement-breakpoint
CREATE INDEX `push_subscriptions_user_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE INDEX `push_subscriptions_endpoint_idx` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE INDEX `rank_tracking_user_idx` ON `rank_tracking` (`userId`);--> statement-breakpoint
CREATE INDEX `rank_tracking_keyword_idx` ON `rank_tracking` (`keyword`);--> statement-breakpoint
CREATE INDEX `rank_tracking_seo_analysis_idx` ON `rank_tracking` (`seoAnalysisId`);--> statement-breakpoint
CREATE INDEX `rank_tracking_created_at_idx` ON `rank_tracking` (`createdAt`);--> statement-breakpoint
CREATE INDEX `site_audits_user_idx` ON `site_audits` (`userId`);--> statement-breakpoint
CREATE INDEX `site_audits_project_idx` ON `site_audits` (`projectId`);--> statement-breakpoint
CREATE INDEX `site_audits_created_at_idx` ON `site_audits` (`createdAt`);