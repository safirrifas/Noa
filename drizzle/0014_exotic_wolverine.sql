CREATE TABLE `ai_generated_content` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`brief_id` int,
	`prompt` text NOT NULL,
	`content_type` varchar(100),
	`target_keyword` varchar(500),
	`tone` varchar(50),
	`word_count` int,
	`generated_text` text NOT NULL,
	`seo_score` int,
	`readability_score` int,
	`keyword_density` varchar(20),
	`model` varchar(50),
	`tokens_used` int,
	`generation_time` int,
	`is_edited` int DEFAULT 0,
	`is_favorite` int DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_generated_content_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `content_briefs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`target_keyword` varchar(500) NOT NULL,
	`title` text NOT NULL,
	`target_word_count` int,
	`reading_level` varchar(50),
	`content_type` varchar(50),
	`tone` varchar(50),
	`primary_keywords` json,
	`secondary_keywords` json,
	`lsi_keywords` json,
	`target_audience` text,
	`search_intent` varchar(50),
	`outline` json,
	`headings` json,
	`questions_to_answer` json,
	`top_competitors` json,
	`competitor_word_count` int,
	`competitor_headings` json,
	`content_gaps` json,
	`suggested_topics` json,
	`internal_link_suggestions` json,
	`external_link_suggestions` json,
	`image_suggestions` json,
	`meta_title` varchar(255),
	`meta_description` text,
	`focus_keyphrase` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `content_briefs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `keyword_gaps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`my_domain` varchar(255) NOT NULL,
	`competitor_domain` varchar(255) NOT NULL,
	`total_gaps` int,
	`high_opportunity_gaps` int,
	`gap_keywords` json,
	`potential_traffic` int,
	`avg_difficulty` varchar(20),
	`avg_opportunity` varchar(20),
	`quick_wins` json,
	`long_term_targets` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `keyword_gaps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `ai_generated_content_user_id_idx` ON `ai_generated_content` (`user_id`);--> statement-breakpoint
CREATE INDEX `ai_generated_content_brief_id_idx` ON `ai_generated_content` (`brief_id`);--> statement-breakpoint
CREATE INDEX `content_briefs_user_id_idx` ON `content_briefs` (`user_id`);--> statement-breakpoint
CREATE INDEX `content_briefs_target_keyword_idx` ON `content_briefs` (`target_keyword`);--> statement-breakpoint
CREATE INDEX `keyword_gaps_user_id_idx` ON `keyword_gaps` (`user_id`);--> statement-breakpoint
CREATE INDEX `keyword_gaps_my_domain_idx` ON `keyword_gaps` (`my_domain`);