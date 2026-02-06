import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint, json, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: varchar("password_hash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Tabla de análisis de sentimientos
 */
export const sentimentAnalyses = mysqlTable("sentiment_analyses", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("project_id").notNull(),
  sourceType: mysqlEnum("source_type", ["extraction", "transcription", "text"]).notNull(),
  sourceId: int("source_id"),
  content: text("content").notNull(),
  sentiment: mysqlEnum("sentiment", ["positive", "negative", "neutral", "mixed"]).notNull(),
  confidence: int("confidence").notNull(), // 0-100
  emotions: text("emotions"), // JSON: {joy: 0.8, sadness: 0.1, ...}
  keywords: text("keywords"), // JSON array
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SentimentAnalysis = typeof sentimentAnalyses.$inferSelect;
export type InsertSentimentAnalysis = typeof sentimentAnalyses.$inferInsert;

/**
 * Tabla de integraciones web
 */
export const webIntegrations = mysqlTable("web_integrations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("project_id").notNull(),
  platform: mysqlEnum("platform", ["wordpress", "prestashop", "custom"]).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  url: text("url").notNull(),
  credentials: text("credentials"), // JSON encrypted
  status: mysqlEnum("status", ["active", "inactive", "error"]).default("active").notNull(),
  lastSync: timestamp("last_sync"),
  config: text("config"), // JSON
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type WebIntegration = typeof webIntegrations.$inferSelect;
export type InsertWebIntegration = typeof webIntegrations.$inferInsert;

/**
 * Tabla de plantillas personalizables
 */
export const customTemplates = mysqlTable("custom_templates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: mysqlEnum("category", ["code", "config", "document", "api"]).notNull(),
  language: varchar("language", { length: 50 }),
  template: text("template").notNull(), // Template content with variables
  variables: text("variables"), // JSON: [{name, type, default, required}]
  conditions: text("conditions"), // JSON: conditional logic
  isPublic: int("is_public").default(0).notNull(), // 0 = private, 1 = public
  userId: int("user_id").notNull(),
  usageCount: int("usage_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type CustomTemplate = typeof customTemplates.$inferSelect;
export type InsertCustomTemplate = typeof customTemplates.$inferInsert;

/**
 * Notifications table for user alerts
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: mysqlEnum("type", ["extraction", "generation", "sentiment", "automation", "system"]).notNull(),
  isRead: int("isRead").default(0).notNull(), // 0 = unread, 1 = read
  relatedId: int("relatedId"), // ID of related extraction, generation, etc.
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Favorites table for user bookmarks
 */
export const favorites = mysqlTable("favorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  itemType: mysqlEnum("itemType", ["project", "template", "automation"]).notNull(),
  itemId: int("itemId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = typeof favorites.$inferInsert;

/**
 * Diagnostics table for system/web/app analysis
 */
export const diagnostics = mysqlTable("diagnostics", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  diagnosticType: mysqlEnum("diagnosticType", ["system", "web", "app", "hardware"]).notNull(),
  target: text("target").notNull(), // URL, system name, app name, etc.
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  results: text("results"), // JSON with diagnostic results
  metrics: text("metrics"), // JSON with performance metrics
  issues: text("issues"), // JSON with detected issues
  recommendations: text("recommendations"), // JSON with optimization recommendations
  score: int("score"), // Overall health score (0-100)
  error: text("error"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Diagnostic = typeof diagnostics.$inferSelect;
export type InsertDiagnostic = typeof diagnostics.$inferInsert;

/**
 * Tabla de acciones de navegación web automatizada
 */
export const webAutomations = mysqlTable("web_automations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("project_id").notNull(),
  integrationId: int("integration_id"),
  name: varchar("name", { length: 255 }).notNull(),
  url: text("url").notNull(),
  actions: text("actions").notNull(), // JSON: [{type, selector, value}]
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  result: text("result"),
  error: text("error"),
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export type WebAutomation = typeof webAutomations.$inferSelect;
export type InsertWebAutomation = typeof webAutomations.$inferInsert;

/**
 * Tabla de proyectos de IA creados por usuarios
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["extraction", "generation", "mixed"]).notNull(),
  status: mysqlEnum("status", ["active", "completed", "archived"]).default("active").notNull(),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Extractions table - stores data extraction results
 */
export const extractions = mysqlTable("extractions", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  sourceType: mysqlEnum("sourceType", ["pdf", "word", "txt", "web", "database", "json", "yaml", "xml", "config"]).notNull(),
  sourceUrl: text("sourceUrl"),
  sourceFileName: varchar("sourceFileName", { length: 255 }),
  extractedContent: text("extractedContent"),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Extraction = typeof extractions.$inferSelect;
export type InsertExtraction = typeof extractions.$inferInsert;

/**
 * Generations table - stores code and configuration generations
 */
export const generations = mysqlTable("generations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  generationType: mysqlEnum("generationType", [
    "code_python", "code_javascript", "code_typescript", 
    "component_react", "component_vue", "api_rest",
    "config_env", "config_react", "config_vue", "config_server"
  ]).notNull(),
  prompt: text("prompt").notNull(),
  generatedContent: text("generatedContent"),
  language: varchar("language", { length: 50 }),
  templateId: int("templateId"),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Generation = typeof generations.$inferSelect;
export type InsertGeneration = typeof generations.$inferInsert;

/**
 * Templates table - stores reusable templates for generations
 */
export const templates = mysqlTable("templates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: mysqlEnum("category", ["code", "config", "component", "api"]).notNull(),
  templateContent: text("templateContent").notNull(),
  variables: json("variables").$type<string[]>(),
  isPublic: mysqlEnum("isPublic", ["yes", "no"]).default("no").notNull(),
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Template = typeof templates.$inferSelect;
export type InsertTemplate = typeof templates.$inferInsert;

/**
 * Chat history table - stores conversation history with AI
 */
export const chatHistory = mysqlTable("chatHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  role: mysqlEnum("role", ["user", "assistant", "system"]).notNull(),
  content: text("content").notNull(),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatHistory = typeof chatHistory.$inferSelect;
export type InsertChatHistory = typeof chatHistory.$inferInsert;

/**
 * Project versions table - stores version history for projects
 */
export const projectVersions = mysqlTable("projectVersions", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  versionNumber: int("versionNumber").notNull(),
  changes: text("changes"),
  snapshot: json("snapshot").$type<Record<string, unknown>>(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProjectVersion = typeof projectVersions.$inferSelect;
export type InsertProjectVersion = typeof projectVersions.$inferInsert;

/**
 * Image recognition table - stores image analysis results
 */
export const imageRecognitions = mysqlTable("imageRecognitions", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId"),
  userId: int("userId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: varchar("imageKey", { length: 500 }).notNull(),
  fileName: varchar("fileName", { length: 255 }),
  description: text("description"),
  extractedText: text("extractedText"),
  labels: json("labels").$type<string[]>(),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type ImageRecognition = typeof imageRecognitions.$inferSelect;
export type InsertImageRecognition = typeof imageRecognitions.$inferInsert;

/**
 * Voice recognition table - stores audio transcriptions
 */
export const voiceRecognitions = mysqlTable("voiceRecognitions", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId"),
  userId: int("userId").notNull(),
  audioUrl: text("audioUrl").notNull(),
  audioKey: varchar("audioKey", { length: 500 }).notNull(),
  fileName: varchar("fileName", { length: 255 }),
  transcription: text("transcription"),
  language: varchar("language", { length: 10 }),
  duration: int("duration"),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type VoiceRecognition = typeof voiceRecognitions.$inferSelect;
export type InsertVoiceRecognition = typeof voiceRecognitions.$inferInsert;

/**
 * SEO Analysis table - stores keyword analysis and search trends
 */
export const seoAnalyses = mysqlTable("seo_analyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  keyword: varchar("keyword", { length: 500 }).notNull(),
  searchVolume: int("searchVolume"), // Monthly search volume
  competition: mysqlEnum("competition", ["low", "medium", "high"]),
  cpc: int("cpc"), // Cost per click in cents
  trend: mysqlEnum("trend", ["rising", "stable", "falling"]),
  trendData: text("trendData"), // JSON: [{date, value}]
  ranking: int("ranking"), // Current ranking position (1-100+)
  relatedKeywords: text("relatedKeywords"), // JSON: [keyword1, keyword2, ...]
  suggestions: text("suggestions"), // JSON: AI-generated suggestions
  metrics: text("metrics"), // JSON: Additional SEO metrics
  // Advanced SEO metrics
  difficulty: int("difficulty"), // Keyword difficulty (0-100)
  ctr: int("ctr"), // Estimated click-through rate (0-100)
  intent: mysqlEnum("intent", ["informational", "transactional", "navigational", "commercial"]),
  opportunity: int("opportunity"), // Opportunity score (0-100)
  longTailVariants: text("longTailVariants"), // JSON: long-tail keyword variants
  cluster: varchar("cluster", { length: 255 }), // Keyword cluster/topic
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SeoAnalysis = typeof seoAnalyses.$inferSelect;
export type InsertSeoAnalysis = typeof seoAnalyses.$inferInsert;

/**
 * Alerts table - stores system alerts and notifications
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["diagnostic_critical", "seo_change", "project_inactive", "system"]).notNull(),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  relatedType: mysqlEnum("relatedType", ["project", "diagnostic", "seo", "none"]),
  relatedId: int("relatedId"),
  isRead: mysqlEnum("isRead", ["yes", "no"]).default("no").notNull(),
  isResolved: mysqlEnum("isResolved", ["yes", "no"]).default("no").notNull(),
  metadata: text("metadata"), // JSON with additional data
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  readAt: timestamp("readAt"),
  resolvedAt: timestamp("resolvedAt"),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * Shares table - stores shared resources between users
 */
export const shares = mysqlTable("shares", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(), // User who shared the resource
  sharedWithId: int("sharedWithId").notNull(), // User receiving the share
  resourceType: mysqlEnum("resourceType", ["project", "diagnostic", "seo", "template"]).notNull(),
  resourceId: int("resourceId").notNull(),
  permission: mysqlEnum("permission", ["view", "edit"]).default("view").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Share = typeof shares.$inferSelect;
export type InsertShare = typeof shares.$inferInsert;

/**
 * Comments table - stores comments on shared resources
 */
export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  resourceType: mysqlEnum("resourceType", ["project", "diagnostic", "seo", "template"]).notNull(),
  resourceId: int("resourceId").notNull(),
  content: text("content").notNull(),
  parentId: int("parentId"), // For nested comments/replies
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;


/**
 * Activity logs table - tracks all actions on resources for audit and history
 */
export const activityLogs = mysqlTable("activity_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // User who performed the action
  resourceType: mysqlEnum("resourceType", ["project", "diagnostic", "seo", "template", "automation"]).notNull(),
  resourceId: int("resourceId").notNull(),
  action: mysqlEnum("action", ["access", "create", "edit", "delete", "share", "comment", "favorite"]).notNull(),
  metadata: text("metadata"), // JSON: {changes: {...}, comment: "...", sharedWith: userId, etc}
  ipAddress: varchar("ipAddress", { length: 45 }), // IPv4 or IPv6
  userAgent: text("userAgent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  // Indexes for efficient queries
  userIdx: index("user_idx").on(table.userId),
  resourceIdx: index("resource_idx").on(table.resourceType, table.resourceId),
  actionIdx: index("action_idx").on(table.action),
  createdAtIdx: index("created_at_idx").on(table.createdAt),
}));

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;


// Push subscriptions table
export const pushSubscriptions = mysqlTable("push_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: varchar("endpoint", { length: 500 }).notNull(),
  p256dhKey: text("p256dh_key").notNull(),
  authKey: text("auth_key").notNull(),
  userAgent: text("user_agent"),
  isActive: int("is_active").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
}, (table) => ({
  userIdx: index("push_subscriptions_user_idx").on(table.userId),
  endpointIdx: index("push_subscriptions_endpoint_idx").on(table.endpoint),
}));

export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;


/**
 * Rank Tracking table - tracks keyword rankings over time
 */
export const rankTracking = mysqlTable("rank_tracking", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  seoAnalysisId: int("seoAnalysisId"), // Link to seo_analyses
  keyword: varchar("keyword", { length: 500 }).notNull(),
  url: text("url"), // Target URL being tracked
  position: int("position"), // Current ranking position (1-100+)
  previousPosition: int("previousPosition"), // Previous ranking for comparison
  searchEngine: mysqlEnum("searchEngine", ["google", "bing", "yahoo"]).default("google").notNull(),
  location: varchar("location", { length: 100 }), // Geographic location (e.g., "US", "Spain", "Madrid")
  device: mysqlEnum("device", ["desktop", "mobile"]).default("desktop").notNull(),
  visibilityScore: int("visibilityScore"), // Visibility score (0-100)
  serpFeatures: text("serpFeatures"), // JSON: featured snippets, local pack, etc.
  competitorPositions: text("competitorPositions"), // JSON: [{domain, position}]
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("rank_tracking_user_idx").on(table.userId),
  keywordIdx: index("rank_tracking_keyword_idx").on(table.keyword),
  seoAnalysisIdx: index("rank_tracking_seo_analysis_idx").on(table.seoAnalysisId),
  createdAtIdx: index("rank_tracking_created_at_idx").on(table.createdAt),
}));

export type RankTracking = typeof rankTracking.$inferSelect;
export type InsertRankTracking = typeof rankTracking.$inferInsert;

/**
 * Site Audits table - stores technical SEO audit results
 */
export const siteAudits = mysqlTable("site_audits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  url: text("url").notNull(),
  score: int("score"), // Overall health score (0-100)
  crawlStatus: mysqlEnum("crawlStatus", ["pending", "crawling", "completed", "failed"]).default("pending").notNull(),
  // Crawl issues
  errors404: int("errors404").default(0),
  errors500: int("errors500").default(0),
  redirects301: int("redirects301").default(0),
  redirects302: int("redirects302").default(0),
  // On-page SEO issues
  missingTitles: int("missingTitles").default(0),
  duplicateTitles: int("duplicateTitles").default(0),
  missingMetaDescriptions: int("missingMetaDescriptions").default(0),
  duplicateMetaDescriptions: int("duplicateMetaDescriptions").default(0),
  missingH1: int("missingH1").default(0),
  missingAltText: int("missingAltText").default(0),
  // Performance metrics
  loadTime: int("loadTime"), // Page load time in milliseconds
  firstContentfulPaint: int("firstContentfulPaint"),
  largestContentfulPaint: int("largestContentfulPaint"),
  cumulativeLayoutShift: int("cumulativeLayoutShift"), // Stored as integer (multiply by 1000)
  // Content quality
  thinContent: int("thinContent"), // Pages with <300 words
  duplicateContent: int("duplicateContent"),
  brokenLinks: int("brokenLinks"),
  // Technical
  httpsEnabled: int("httpsEnabled").default(0), // 0 = no, 1 = yes
  mobileFriendly: int("mobileFriendly").default(0),
  structuredDataValid: int("structuredDataValid").default(0),
  robotsTxtValid: int("robotsTxtValid").default(0),
  sitemapValid: int("sitemapValid").default(0),
  // Detailed results
  issues: text("issues"), // JSON: [{type, severity, message, url}]
  recommendations: text("recommendations"), // JSON: AI-generated recommendations
  pagesAnalyzed: int("pagesAnalyzed").default(0),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
}, (table) => ({
  userIdx: index("site_audits_user_idx").on(table.userId),
  projectIdx: index("site_audits_project_idx").on(table.projectId),
  createdAtIdx: index("site_audits_created_at_idx").on(table.createdAt),
}));

export type SiteAudit = typeof siteAudits.$inferSelect;
export type InsertSiteAudit = typeof siteAudits.$inferInsert;

/**
 * Competitors table - stores competitor analysis data
 */
export const competitors = mysqlTable("competitors", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  domain: varchar("domain", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }),
  // Discovery metrics
  overlapScore: int("overlapScore"), // Keyword overlap score (0-100)
  commonKeywords: int("commonKeywords"), // Number of shared keywords
  marketShare: int("marketShare"), // Estimated market share (0-100)
  // Traffic estimates
  organicTraffic: int("organicTraffic"), // Estimated monthly organic traffic
  paidTraffic: int("paidTraffic"), // Estimated monthly paid traffic
  // Authority metrics
  domainAuthority: int("domainAuthority"), // Domain authority (0-100)
  backlinks: int("backlinks"), // Total backlinks
  referringDomains: int("referringDomains"), // Unique referring domains
  // Keyword data
  topKeywords: text("topKeywords"), // JSON: [{keyword, position, volume}]
  keywordGaps: text("keywordGaps"), // JSON: keywords they rank for but we don't
  // Content analysis
  topPages: text("topPages"), // JSON: [{url, traffic, keywords}]
  contentStrategy: text("contentStrategy"), // JSON: AI analysis of content strategy
  // Status
  lastAnalyzed: timestamp("lastAnalyzed"),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdx: index("competitors_user_idx").on(table.userId),
  projectIdx: index("competitors_project_idx").on(table.projectId),
  domainIdx: index("competitors_domain_idx").on(table.domain),
}));

export type Competitor = typeof competitors.$inferSelect;
export type InsertCompetitor = typeof competitors.$inferInsert;


/**
 * Backlinks table - stores backlink analysis data
 */
export const backlinks = mysqlTable("backlinks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  targetUrl: text("targetUrl").notNull(), // URL being analyzed
  sourceUrl: text("sourceUrl").notNull(), // URL linking to target
  sourceDomain: varchar("sourceDomain", { length: 255 }),
  anchorText: text("anchorText"),
  linkType: mysqlEnum("linkType", ["dofollow", "nofollow"]).default("dofollow").notNull(),
  // Authority metrics
  domainAuthority: int("domainAuthority"), // 0-100
  pageAuthority: int("pageAuthority"), // 0-100
  trustScore: int("trustScore"), // 0-100
  spamScore: int("spamScore"), // 0-100
  // Link attributes
  isInternal: int("isInternal").default(0).notNull(), // 0 = external, 1 = internal
  isToxic: int("isToxic").default(0).notNull(), // 0 = healthy, 1 = toxic
  linkPosition: mysqlEnum("linkPosition", ["content", "footer", "sidebar", "navigation"]),
  // Discovery
  firstSeen: timestamp("firstSeen"),
  lastSeen: timestamp("lastSeen"),
  status: mysqlEnum("status", ["active", "lost", "broken"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("backlinks_user_idx").on(table.userId),
  projectIdx: index("backlinks_project_idx").on(table.projectId),
  targetUrlIdx: index("backlinks_target_url_idx").on(table.targetUrl),
  sourceDomainIdx: index("backlinks_source_domain_idx").on(table.sourceDomain),
}));

export type Backlink = typeof backlinks.$inferSelect;
export type InsertBacklink = typeof backlinks.$inferInsert;

/**
 * Content Analyses table - stores content optimization analysis
 */
export const contentAnalyses = mysqlTable("content_analyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  url: text("url"),
  title: text("title"),
  content: text("content").notNull(),
  targetKeyword: varchar("targetKeyword", { length: 500 }),
  // SEO Scores
  overallScore: int("overallScore"), // 0-100
  keywordOptimization: int("keywordOptimization"), // 0-100
  readabilityScore: int("readabilityScore"), // 0-100
  contentQuality: int("contentQuality"), // 0-100
  // Content metrics
  wordCount: int("wordCount"),
  sentenceCount: int("sentenceCount"),
  paragraphCount: int("paragraphCount"),
  headingCount: int("headingCount"),
  imageCount: int("imageCount"),
  linkCount: int("linkCount"),
  // Keyword analysis
  keywordDensity: int("keywordDensity"), // Percentage * 100 (e.g., 2.5% = 250)
  keywordFrequency: int("keywordFrequency"),
  lsiKeywords: text("lsiKeywords"), // JSON array
  // Readability
  fleschReadingEase: int("fleschReadingEase"), // 0-100
  avgWordsPerSentence: int("avgWordsPerSentence"),
  avgSyllablesPerWord: int("avgSyllablesPerWord"),
  // AI Analysis
  suggestions: text("suggestions"), // JSON: AI-generated improvement suggestions
  missingElements: text("missingElements"), // JSON: missing SEO elements
  competitorComparison: text("competitorComparison"), // JSON: comparison with top-ranking content
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
}, (table) => ({
  userIdx: index("content_analyses_user_idx").on(table.userId),
  projectIdx: index("content_analyses_project_idx").on(table.projectId),
  createdAtIdx: index("content_analyses_created_at_idx").on(table.createdAt),
}));

export type ContentAnalysis = typeof contentAnalyses.$inferSelect;
export type InsertContentAnalysis = typeof contentAnalyses.$inferInsert;

/**
 * Competitor Keywords table - stores competitor keyword analysis
 */
export const competitorKeywords = mysqlTable("competitor_keywords", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  competitorId: int("competitorId").notNull(), // Reference to competitors table
  keyword: varchar("keyword", { length: 500 }).notNull(),
  position: int("position"), // Current ranking position
  previousPosition: int("previousPosition"),
  searchVolume: int("searchVolume"),
  difficulty: int("difficulty"), // 0-100
  estimatedTraffic: int("estimatedTraffic"),
  url: text("url"), // Ranking URL
  // Gap analysis
  isGap: int("isGap").default(0).notNull(), // 0 = we also rank, 1 = gap opportunity
  ourPosition: int("ourPosition"), // Our position for this keyword (if we rank)
  opportunityScore: int("opportunityScore"), // 0-100
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdx: index("competitor_keywords_user_idx").on(table.userId),
  competitorIdx: index("competitor_keywords_competitor_idx").on(table.competitorId),
  keywordIdx: index("competitor_keywords_keyword_idx").on(table.keyword),
}));

export type CompetitorKeyword = typeof competitorKeywords.$inferSelect;
export type InsertCompetitorKeyword = typeof competitorKeywords.$inferInsert;


// ============================================
// FASE 3: AI Writing Assistant & Content Brief
// ============================================

export const contentBriefs = mysqlTable("content_briefs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  targetKeyword: varchar("target_keyword", { length: 500 }).notNull(),
  title: text("title").notNull(),
  
  // Brief Structure
  targetWordCount: int("target_word_count"),
  readingLevel: varchar("reading_level", { length: 50 }), // beginner, intermediate, advanced
  contentType: varchar("content_type", { length: 50 }), // blog, article, guide, tutorial, landing_page
  tone: varchar("tone", { length: 50 }), // professional, casual, friendly, authoritative
  
  // SEO Requirements
  primaryKeywords: json("primary_keywords"), // JSON array
  secondaryKeywords: json("secondary_keywords"), // JSON array
  lsiKeywords: json("lsi_keywords"), // JSON array
  targetAudience: text("target_audience"),
  searchIntent: varchar("search_intent", { length: 50 }), // informational, transactional, navigational, commercial
  
  // Content Structure
  outline: json("outline"), // JSON array of sections
  headings: json("headings"), // JSON array of H2/H3
  questionsToAnswer: json("questions_to_answer"), // JSON array
  
  // Competitor Analysis
  topCompetitors: json("top_competitors"), // JSON array of URLs
  competitorWordCount: int("competitor_word_count"),
  competitorHeadings: json("competitor_headings"), // JSON array
  contentGaps: json("content_gaps"), // JSON array
  
  // AI Suggestions
  suggestedTopics: json("suggested_topics"), // JSON array
  internalLinkSuggestions: json("internal_link_suggestions"), // JSON array
  externalLinkSuggestions: json("external_link_suggestions"), // JSON array
  imageSuggestions: json("image_suggestions"), // JSON array
  
  // Metadata
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: text("meta_description"),
  focusKeyphrase: varchar("focus_keyphrase", { length: 255 }),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("content_briefs_user_id_idx").on(table.userId),
  targetKeywordIdx: index("content_briefs_target_keyword_idx").on(table.targetKeyword),
}));

export type ContentBrief = typeof contentBriefs.$inferSelect;
export type InsertContentBrief = typeof contentBriefs.$inferInsert;

export const aiGeneratedContent = mysqlTable("ai_generated_content", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  briefId: int("brief_id"), // Optional reference to content brief
  
  // Input
  prompt: text("prompt").notNull(),
  contentType: varchar("content_type", { length: 100 }), // paragraph, headline, meta_description, introduction, conclusion, full_article
  targetKeyword: varchar("target_keyword", { length: 500 }),
  tone: varchar("tone", { length: 50 }),
  wordCount: int("word_count"),
  
  // Output
  generatedText: text("generated_text").notNull(),
  
  // Quality Metrics
  seoScore: int("seo_score"), // 0-100
  readabilityScore: int("readability_score"), // 0-100
  keywordDensity: varchar("keyword_density", { length: 20 }),
  
  // Metadata
  model: varchar("model", { length: 50 }), // gpt-4, gpt-3.5-turbo
  tokensUsed: int("tokens_used"),
  generationTime: int("generation_time"), // milliseconds
  
  // User Actions
  isEdited: int("is_edited").default(0),
  isFavorite: int("is_favorite").default(0),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("ai_generated_content_user_id_idx").on(table.userId),
  briefIdIdx: index("ai_generated_content_brief_id_idx").on(table.briefId),
}));

export type AIGeneratedContent = typeof aiGeneratedContent.$inferSelect;
export type InsertAIGeneratedContent = typeof aiGeneratedContent.$inferInsert;

export const keywordGaps = mysqlTable("keyword_gaps", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  
  // Analysis Input
  myDomain: varchar("my_domain", { length: 255 }).notNull(),
  competitorDomain: varchar("competitor_domain", { length: 255 }).notNull(),
  
  // Gap Analysis Results
  totalGaps: int("total_gaps"),
  highOpportunityGaps: int("high_opportunity_gaps"), // Count of gaps with opportunity > 70
  
  // Keywords
  gapKeywords: json("gap_keywords"), // JSON array of keyword objects
  
  // Aggregate Metrics
  potentialTraffic: int("potential_traffic"), // Sum of search volumes
  avgDifficulty: varchar("avg_difficulty", { length: 20 }),
  avgOpportunity: varchar("avg_opportunity", { length: 20 }),
  
  // Recommendations
  quickWins: json("quick_wins"), // JSON array - low difficulty, high opportunity
  longTermTargets: json("long_term_targets"), // JSON array - high difficulty, high opportunity
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("keyword_gaps_user_id_idx").on(table.userId),
  myDomainIdx: index("keyword_gaps_my_domain_idx").on(table.myDomain),
}));

export type KeywordGap = typeof keywordGaps.$inferSelect;
export type InsertKeywordGap = typeof keywordGaps.$inferInsert;


// ============================================
// SISTEMA DE AUTO-MEJORA (SOLO CREADOR)
// ============================================

export const systemImprovements = mysqlTable("system_improvements", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: varchar("creator_id", { length: 255 }).notNull(), // OWNER_OPEN_ID
  
  // Comando y análisis
  command: text("command").notNull(), // Orden en lenguaje natural
  interpretation: text("interpretation"), // Interpretación de la IA
  executionPlan: json("execution_plan"), // Plan detallado de ejecución
  
  // Estado
  status: varchar("status", { length: 50 }).notNull().default('pending'), // pending, processing, completed, failed, rolled_back
  priority: varchar("priority", { length: 20 }).default('medium'), // low, medium, high, critical
  category: varchar("category", { length: 50 }), // feature, bugfix, optimization, security, ui, backend
  
  // Tiempo
  estimatedTime: int("estimated_time"), // minutos estimados
  actualTime: int("actual_time"), // minutos reales
  
  // Cambios realizados
  filesAffected: json("files_affected"), // Array de archivos modificados
  changesApplied: json("changes_applied"), // Descripción detallada de cambios
  rollbackData: json("rollback_data"), // Datos para revertir cambios
  
  // Resultados
  success: int("success").default(0), // 1 si exitoso, 0 si falló
  errorMessage: text("error_message"), // Mensaje de error si falló
  
  // Aprobación
  requiresApproval: int("requires_approval").default(1), // 1 si requiere aprobación manual
  approvedAt: timestamp("approved_at"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  creatorIdIdx: index("system_improvements_creator_id_idx").on(table.creatorId),
  statusIdx: index("system_improvements_status_idx").on(table.status),
  categoryIdx: index("system_improvements_category_idx").on(table.category),
}));

export type SystemImprovement = typeof systemImprovements.$inferSelect;
export type InsertSystemImprovement = typeof systemImprovements.$inferInsert;

export const improvementLogs = mysqlTable("improvement_logs", {
  id: int("id").autoincrement().primaryKey(),
  improvementId: int("improvement_id").notNull(),
  
  // Log info
  logType: varchar("log_type", { length: 20 }).notNull(), // info, warning, error, success
  message: text("message").notNull(),
  details: json("details"), // Información adicional
  
  // Contexto
  step: varchar("step", { length: 100 }), // Paso del proceso (interpretation, execution, verification, etc.)
  fileAffected: varchar("file_affected", { length: 500 }), // Archivo relacionado si aplica
  
  timestamp: timestamp("timestamp").defaultNow().notNull(),
}, (table) => ({
  improvementIdIdx: index("improvement_logs_improvement_id_idx").on(table.improvementId),
  logTypeIdx: index("improvement_logs_log_type_idx").on(table.logType),
}));

export type ImprovementLog = typeof improvementLogs.$inferSelect;
export type InsertImprovementLog = typeof improvementLogs.$inferInsert;

// ============================================
// NOABOT - WEB SCRAPING INTELIGENTE
// ============================================

export const noabotCrawls = mysqlTable("noabot_crawls", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  projectId: int("project_id"),

  startUrl: text("start_url").notNull(),
  config: json("config"),

  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, running, completed, failed
  totalPages: int("total_pages"),
  pagesData: json("pages_data"), // Datos de páginas crawleadas (limitado)
  sitemap: json("sitemap"), // URLs del sitemap generado
  stats: json("stats"), // Estadísticas del crawl
  errors: json("errors"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  userIdIdx: index("noabot_crawls_user_id_idx").on(table.userId),
  statusIdx: index("noabot_crawls_status_idx").on(table.status),
}));

export type NoaBotCrawl = typeof noabotCrawls.$inferSelect;
export type InsertNoaBotCrawl = typeof noabotCrawls.$inferInsert;

export const noabotExtractions = mysqlTable("noabot_extractions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  projectId: int("project_id"),

  url: text("url").notNull(),
  schema: varchar("schema", { length: 100 }),
  data: json("data").notNull(),
  confidence: int("confidence"), // 0-100

  status: varchar("status", { length: 20 }).notNull().default("completed"),
  errors: json("errors"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("noabot_extractions_user_id_idx").on(table.userId),
}));

export type NoaBotExtraction = typeof noabotExtractions.$inferSelect;
export type InsertNoaBotExtraction = typeof noabotExtractions.$inferInsert;

export const noabotMonitors = mysqlTable("noabot_monitors", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  projectId: int("project_id"),

  url: text("url").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  checkInterval: int("check_interval").notNull().default(60), // minutos
  config: json("config"),

  status: varchar("status", { length: 20 }).notNull().default("active"), // active, paused, deleted
  lastSnapshot: json("last_snapshot"),
  lastChecked: timestamp("last_checked"),
  changesDetected: int("changes_detected").default(0),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("noabot_monitors_user_id_idx").on(table.userId),
  statusIdx: index("noabot_monitors_status_idx").on(table.status),
}));

export type NoaBotMonitor = typeof noabotMonitors.$inferSelect;
export type InsertNoaBotMonitor = typeof noabotMonitors.$inferInsert;

export const noabotMonitorAlerts = mysqlTable("noabot_monitor_alerts", {
  id: int("id").autoincrement().primaryKey(),
  monitorId: int("monitor_id").notNull(),
  userId: int("user_id").notNull(),

  changes: json("changes").notNull(),
  severity: varchar("severity", { length: 20 }).notNull(), // low, medium, high
  acknowledged: int("acknowledged").default(0),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  monitorIdIdx: index("noabot_alerts_monitor_id_idx").on(table.monitorId),
  userIdIdx: index("noabot_alerts_user_id_idx").on(table.userId),
}));

export type NoaBotMonitorAlert = typeof noabotMonitorAlerts.$inferSelect;
export type InsertNoaBotMonitorAlert = typeof noabotMonitorAlerts.$inferInsert;

export const noabotAnalyses = mysqlTable("noabot_analyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  projectId: int("project_id"),

  url: text("url").notNull(),
  contentType: varchar("content_type", { length: 50 }),
  language: varchar("language", { length: 10 }),
  sentiment: varchar("sentiment", { length: 20 }),
  qualityScore: int("quality_score"),
  topics: json("topics"),
  summary: text("summary"),
  fullAnalysis: json("full_analysis"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("noabot_analyses_user_id_idx").on(table.userId),
}));

export type NoaBotAnalysis = typeof noabotAnalyses.$inferSelect;
export type InsertNoaBotAnalysis = typeof noabotAnalyses.$inferInsert;

// ============================================
// GOOGLE API TOKENS
// ============================================

export const googleTokens = mysqlTable("google_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().unique(),

  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  scope: text("scope"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("google_tokens_user_id_idx").on(table.userId),
}));

export type GoogleToken = typeof googleTokens.$inferSelect;
export type InsertGoogleToken = typeof googleTokens.$inferInsert;
