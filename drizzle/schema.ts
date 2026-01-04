import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint, json, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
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
