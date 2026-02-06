import { eq, desc, and, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  projects, InsertProject, Project,
  extractions, InsertExtraction, Extraction,
  generations, InsertGeneration, Generation,
  templates, InsertTemplate, Template,
  chatHistory, InsertChatHistory, ChatHistory,
  projectVersions, InsertProjectVersion, ProjectVersion,
  imageRecognitions, InsertImageRecognition, ImageRecognition,
  voiceRecognitions, InsertVoiceRecognition, VoiceRecognition,
  sentimentAnalyses, InsertSentimentAnalysis, SentimentAnalysis,
  webIntegrations, InsertWebIntegration, WebIntegration,
  webAutomations, InsertWebAutomation, WebAutomation,
  customTemplates, InsertCustomTemplate, CustomTemplate,
  notifications, InsertNotification, Notification,
  favorites, InsertFavorite, Favorite,
  diagnostics, InsertDiagnostic, Diagnostic,
  seoAnalyses, InsertSeoAnalysis, SeoAnalysis,
  alerts, InsertAlert, Alert,
  shares, InsertShare, Share,
  comments, InsertComment, Comment,
  activityLogs, InsertActivityLog, ActivityLog,
  rankTracking, InsertRankTracking, RankTracking,
  siteAudits, InsertSiteAudit, SiteAudit,
  competitors, InsertCompetitor, Competitor,
  backlinks, InsertBacklink, Backlink,
  contentAnalyses, InsertContentAnalysis, ContentAnalysis,
  competitorKeywords, InsertCompetitorKeyword, CompetitorKeyword,
  systemImprovements, InsertSystemImprovement, SystemImprovement,
  improvementLogs, InsertImprovementLog, ImprovementLog,
  aiGeneratedContent, InsertAIGeneratedContent, AIGeneratedContent,
  contentBriefs, InsertContentBrief, ContentBrief,
  keywordGaps, InsertKeywordGap, KeywordGap,
  noabotCrawls, InsertNoaBotCrawl, NoaBotCrawl,
  noabotExtractions, InsertNoaBotExtraction, NoaBotExtraction,
  noabotMonitors, InsertNoaBotMonitor, NoaBotMonitor,
  noabotMonitorAlerts, InsertNoaBotMonitorAlert, NoaBotMonitorAlert,
  noabotAnalyses, InsertNoaBotAnalysis, NoaBotAnalysis,
  googleTokens, InsertGoogleToken, GoogleToken
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER HELPERS ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUser(user: Omit<InsertUser, 'id'>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(users).values(user);
  const userId = Number((result as any).insertId);
  
  // Retornar el usuario creado
  const created = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return created[0];
}

export async function updateUserLastSignIn(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, userId));
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function deleteUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(users).where(eq(users.id, userId));
}

export async function updateUserRole(userId: number, role: 'user' | 'admin') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users)
    .set({ role })
    .where(eq(users.id, userId));
}

// ============ PROJECT HELPERS ============

export async function createProject(project: InsertProject): Promise<Project> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projects).values(project);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(projects).where(eq(projects.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created project");
  
  return created[0];
}

export async function getProjectsByUserId(userId: number): Promise<Project[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.updatedAt));
}

export async function getProjectById(projectId: number): Promise<Project | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  return result[0];
}

export async function updateProject(projectId: number, updates: Partial<InsertProject>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(projects).set(updates).where(eq(projects.id, projectId));
}

export async function deleteProject(projectId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(projects).where(eq(projects.id, projectId));
}

// ============ EXTRACTION HELPERS ============

export async function createExtraction(extraction: InsertExtraction): Promise<Extraction> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(extractions).values(extraction);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(extractions).where(eq(extractions.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created extraction");
  
  return created[0];
}

export async function getExtractionsByProjectId(projectId: number): Promise<Extraction[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(extractions).where(eq(extractions.projectId, projectId)).orderBy(desc(extractions.createdAt));
}

export async function getExtractionsByUserId(userId: number): Promise<Extraction[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(extractions).where(eq(extractions.userId, userId)).orderBy(desc(extractions.createdAt));
}

export async function updateExtraction(extractionId: number, updates: Partial<InsertExtraction>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(extractions).set(updates).where(eq(extractions.id, extractionId));
}

// ============ GENERATION HELPERS ============

export async function createGeneration(generation: InsertGeneration): Promise<Generation> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(generations).values(generation);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(generations).where(eq(generations.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created generation");
  
  return created[0];
}

export async function getGenerationsByProjectId(projectId: number): Promise<Generation[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(generations).where(eq(generations.projectId, projectId)).orderBy(desc(generations.createdAt));
}

export async function getGenerationsByUserId(userId: number): Promise<Generation[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(generations).where(eq(generations.userId, userId)).orderBy(desc(generations.createdAt));
}

export async function updateGeneration(generationId: number, updates: Partial<InsertGeneration>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(generations).set(updates).where(eq(generations.id, generationId));
}

// ============ TEMPLATE HELPERS ============

export async function createTemplate(template: InsertTemplate): Promise<Template> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(templates).values(template);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(templates).where(eq(templates.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created template");
  
  return created[0];
}

export async function getTemplatesByUserId(userId: number): Promise<Template[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(templates).where(eq(templates.userId, userId)).orderBy(desc(templates.createdAt));
}

export async function getPublicTemplates(): Promise<Template[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(templates).where(eq(templates.isPublic, "yes")).orderBy(desc(templates.usageCount));
}

export async function getTemplateById(templateId: number): Promise<Template | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(templates).where(eq(templates.id, templateId)).limit(1);
  return result[0];
}

export async function updateTemplate(templateId: number, updates: Partial<InsertTemplate>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(templates).set(updates).where(eq(templates.id, templateId));
}

export async function deleteTemplate(templateId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(templates).where(eq(templates.id, templateId));
}

export async function incrementTemplateUsage(templateId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const template = await getTemplateById(templateId);
  if (template) {
    await db.update(templates).set({ usageCount: template.usageCount + 1 }).where(eq(templates.id, templateId));
  }
}

// ============ CHAT HISTORY HELPERS ============

export async function createChatMessage(message: InsertChatHistory): Promise<ChatHistory> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(chatHistory).values(message);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(chatHistory).where(eq(chatHistory.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created chat message");
  
  return created[0];
}

export async function getChatHistoryByUserId(userId: number, limit: number = 50): Promise<ChatHistory[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(chatHistory).where(eq(chatHistory.userId, userId)).orderBy(desc(chatHistory.createdAt)).limit(limit);
}

export async function getChatHistoryByProjectId(projectId: number, limit: number = 50): Promise<ChatHistory[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(chatHistory).where(eq(chatHistory.projectId, projectId)).orderBy(desc(chatHistory.createdAt)).limit(limit);
}

// ============ PROJECT VERSION HELPERS ============

export async function createProjectVersion(version: InsertProjectVersion): Promise<ProjectVersion> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projectVersions).values(version);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(projectVersions).where(eq(projectVersions.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created version");
  
  return created[0];
}

export async function getProjectVersions(projectId: number): Promise<ProjectVersion[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(projectVersions).where(eq(projectVersions.projectId, projectId)).orderBy(desc(projectVersions.versionNumber));
}

// ============ IMAGE RECOGNITION HELPERS ============

export async function createImageRecognition(recognition: InsertImageRecognition): Promise<ImageRecognition> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(imageRecognitions).values(recognition);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(imageRecognitions).where(eq(imageRecognitions.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created image recognition");
  
  return created[0];
}

export async function getImageRecognitionsByUserId(userId: number): Promise<ImageRecognition[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(imageRecognitions).where(eq(imageRecognitions.userId, userId)).orderBy(desc(imageRecognitions.createdAt));
}

export async function getImageRecognitionsByProjectId(projectId: number): Promise<ImageRecognition[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(imageRecognitions).where(eq(imageRecognitions.projectId, projectId)).orderBy(desc(imageRecognitions.createdAt));
}

export async function updateImageRecognition(recognitionId: number, updates: Partial<InsertImageRecognition>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(imageRecognitions).set(updates).where(eq(imageRecognitions.id, recognitionId));
}

// ============ VOICE RECOGNITION HELPERS ============

export async function createVoiceRecognition(recognition: InsertVoiceRecognition): Promise<VoiceRecognition> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(voiceRecognitions).values(recognition);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(voiceRecognitions).where(eq(voiceRecognitions.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created voice recognition");
  
  return created[0];
}

export async function getVoiceRecognitionsByUserId(userId: number): Promise<VoiceRecognition[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(voiceRecognitions).where(eq(voiceRecognitions.userId, userId)).orderBy(desc(voiceRecognitions.createdAt));
}

export async function getVoiceRecognitionsByProjectId(projectId: number): Promise<VoiceRecognition[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(voiceRecognitions).where(eq(voiceRecognitions.projectId, projectId)).orderBy(desc(voiceRecognitions.createdAt));
}

export async function updateVoiceRecognition(recognitionId: number, updates: Partial<InsertVoiceRecognition>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(voiceRecognitions).set(updates).where(eq(voiceRecognitions.id, recognitionId));
}

// ============ SENTIMENT ANALYSIS HELPERS ============

export async function createSentimentAnalysis(analysis: InsertSentimentAnalysis): Promise<SentimentAnalysis> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(sentimentAnalyses).values(analysis);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(sentimentAnalyses).where(eq(sentimentAnalyses.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created sentiment analysis");
  
  return created[0];
}

export async function getSentimentAnalysesByUserId(userId: number, projectId?: number): Promise<SentimentAnalysis[]> {
  const db = await getDb();
  if (!db) return [];

  if (projectId) {
    return db.select().from(sentimentAnalyses)
      .where(and(eq(sentimentAnalyses.userId, userId), eq(sentimentAnalyses.projectId, projectId)))
      .orderBy(desc(sentimentAnalyses.createdAt));
  }

  return db.select().from(sentimentAnalyses).where(eq(sentimentAnalyses.userId, userId)).orderBy(desc(sentimentAnalyses.createdAt));
}

// ============ WEB INTEGRATIONS HELPERS ============

export async function createWebIntegration(integration: InsertWebIntegration): Promise<WebIntegration> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(webIntegrations).values(integration);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(webIntegrations).where(eq(webIntegrations.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created web integration");
  
  return created[0];
}

export async function getWebIntegrationsByUserId(userId: number, projectId?: number): Promise<WebIntegration[]> {
  const db = await getDb();
  if (!db) return [];

  if (projectId) {
    return db.select().from(webIntegrations)
      .where(and(eq(webIntegrations.userId, userId), eq(webIntegrations.projectId, projectId)))
      .orderBy(desc(webIntegrations.createdAt));
  }

  return db.select().from(webIntegrations).where(eq(webIntegrations.userId, userId)).orderBy(desc(webIntegrations.createdAt));
}

export async function getWebIntegrationById(id: number): Promise<WebIntegration | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(webIntegrations).where(eq(webIntegrations.id, id)).limit(1);
  return result[0];
}

export async function updateWebIntegration(id: number, updates: Partial<InsertWebIntegration>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(webIntegrations).set(updates).where(eq(webIntegrations.id, id));
}

// ============ WEB AUTOMATION HELPERS ============

export async function createWebAutomation(automation: InsertWebAutomation): Promise<WebAutomation> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(webAutomations).values(automation);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(webAutomations).where(eq(webAutomations.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created web automation");
  
  return created[0];
}

export async function getWebAutomationsByUserId(userId: number, projectId?: number): Promise<WebAutomation[]> {
  const db = await getDb();
  if (!db) return [];

  if (projectId) {
    return db.select().from(webAutomations)
      .where(and(eq(webAutomations.userId, userId), eq(webAutomations.projectId, projectId)))
      .orderBy(desc(webAutomations.createdAt));
  }

  return db.select().from(webAutomations).where(eq(webAutomations.userId, userId)).orderBy(desc(webAutomations.createdAt));
}

export async function updateWebAutomation(id: number, updates: Partial<InsertWebAutomation>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(webAutomations).set(updates).where(eq(webAutomations.id, id));
}

// ============ CUSTOM TEMPLATES HELPERS ============

export async function createCustomTemplate(template: InsertCustomTemplate): Promise<CustomTemplate> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(customTemplates).values(template);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(customTemplates).where(eq(customTemplates.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created custom template");
  
  return created[0];
}

export async function getCustomTemplatesByUserId(userId: number, category?: string, includePublic?: boolean): Promise<CustomTemplate[]> {
  const db = await getDb();
  if (!db) return [];

  let conditions = [eq(customTemplates.userId, userId)];
  
  if (includePublic) {
    conditions = [or(eq(customTemplates.userId, userId), eq(customTemplates.isPublic, 1))!];
  }

  if (category) {
    return db.select().from(customTemplates)
      .where(and(...conditions, eq(customTemplates.category, category as any)))
      .orderBy(desc(customTemplates.createdAt));
  }

  return db.select().from(customTemplates).where(and(...conditions)).orderBy(desc(customTemplates.createdAt));
}

export async function getCustomTemplateById(id: number): Promise<CustomTemplate | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(customTemplates).where(eq(customTemplates.id, id)).limit(1);
  return result[0];
}

export async function updateCustomTemplate(id: number, updates: Partial<InsertCustomTemplate>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(customTemplates).set(updates).where(eq(customTemplates.id, id));
}

// ============ NOTIFICATIONS HELPERS ============

export async function createNotification(notification: InsertNotification): Promise<Notification> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(notifications).values(notification);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(notifications).where(eq(notifications.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created notification");
  
  return created[0];
}

export async function getNotificationsByUserId(userId: number, unreadOnly?: boolean): Promise<Notification[]> {
  const db = await getDb();
  if (!db) return [];

  if (unreadOnly) {
    return db.select().from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, 0)))
      .orderBy(desc(notifications.createdAt));
  }

  return db.select().from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt));
}

export async function markNotificationAsRead(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications).set({ isRead: 1 }).where(eq(notifications.id, id));
}

export async function markAllNotificationsAsRead(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications).set({ isRead: 1 }).where(eq(notifications.userId, userId));
}

export async function getUnreadNotificationCount(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const result = await db.select().from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, 0)));
  
  return result.length;
}

// ============ FAVORITES HELPERS ============

export async function addFavorite(favorite: InsertFavorite): Promise<Favorite> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if already favorited
  const existing = await db.select().from(favorites)
    .where(and(
      eq(favorites.userId, favorite.userId),
      eq(favorites.itemType, favorite.itemType),
      eq(favorites.itemId, favorite.itemId)
    ))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const result = await db.insert(favorites).values(favorite);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(favorites).where(eq(favorites.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created favorite");
  
  return created[0];
}

export async function removeFavorite(userId: number, itemType: string, itemId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(favorites).where(and(
    eq(favorites.userId, userId),
    eq(favorites.itemType, itemType as any),
    eq(favorites.itemId, itemId)
  ));
}

export async function getFavoritesByUserId(userId: number, itemType?: string): Promise<Favorite[]> {
  const db = await getDb();
  if (!db) return [];

  if (itemType) {
    return db.select().from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.itemType, itemType as any)))
      .orderBy(desc(favorites.createdAt));
  }

  return db.select().from(favorites)
    .where(eq(favorites.userId, userId))
    .orderBy(desc(favorites.createdAt));
}

export async function isFavorite(userId: number, itemType: string, itemId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  const result = await db.select().from(favorites)
    .where(and(
      eq(favorites.userId, userId),
      eq(favorites.itemType, itemType as any),
      eq(favorites.itemId, itemId)
    ))
    .limit(1);

  return result.length > 0;
}

// ============ DIAGNOSTICS HELPERS ============

export async function createDiagnostic(diagnostic: InsertDiagnostic): Promise<Diagnostic> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(diagnostics).values(diagnostic);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(diagnostics).where(eq(diagnostics.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created diagnostic");
  
  return created[0];
}

export async function getDiagnosticsByUserId(userId: number, diagnosticType?: string): Promise<Diagnostic[]> {
  const db = await getDb();
  if (!db) return [];

  if (diagnosticType) {
    return db.select().from(diagnostics)
      .where(and(eq(diagnostics.userId, userId), eq(diagnostics.diagnosticType, diagnosticType as any)))
      .orderBy(desc(diagnostics.createdAt));
  }

  return db.select().from(diagnostics)
    .where(eq(diagnostics.userId, userId))
    .orderBy(desc(diagnostics.createdAt));
}

export async function getDiagnosticById(id: number): Promise<Diagnostic | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(diagnostics).where(eq(diagnostics.id, id)).limit(1);
  return result[0];
}

export async function updateDiagnostic(id: number, updates: Partial<InsertDiagnostic>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(diagnostics).set(updates).where(eq(diagnostics.id, id));
}

// ============ SEO ANALYSIS HELPERS ============

export async function createSeoAnalysis(analysis: InsertSeoAnalysis): Promise<SeoAnalysis> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(seoAnalyses).values(analysis);
  if (!result || !result[0] || !result[0].insertId) {
    throw new Error("Failed to insert SEO analysis");
  }
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(seoAnalyses).where(eq(seoAnalyses.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created SEO analysis");
  
  return created[0];
}

export async function getSeoAnalysesByUserId(userId: number, projectId?: number): Promise<SeoAnalysis[]> {
  const db = await getDb();
  if (!db) return [];

  if (projectId) {
    return db.select().from(seoAnalyses)
      .where(and(eq(seoAnalyses.userId, userId), eq(seoAnalyses.projectId, projectId)))
      .orderBy(desc(seoAnalyses.createdAt));
  }

  return db.select().from(seoAnalyses)
    .where(eq(seoAnalyses.userId, userId))
    .orderBy(desc(seoAnalyses.createdAt));
}

export async function getSeoAnalysisById(id: number): Promise<SeoAnalysis | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(seoAnalyses).where(eq(seoAnalyses.id, id)).limit(1);
  return result[0];
}

export async function getSeoAnalysisByKeyword(userId: number, keyword: string): Promise<SeoAnalysis | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(seoAnalyses)
    .where(and(eq(seoAnalyses.userId, userId), eq(seoAnalyses.keyword, keyword)))
    .orderBy(desc(seoAnalyses.createdAt))
    .limit(1);
  
  return result[0];
}

export async function updateSeoAnalysis(id: number, updates: Partial<InsertSeoAnalysis>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(seoAnalyses).set(updates).where(eq(seoAnalyses.id, id));
}

export async function deleteSeoAnalysis(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(seoAnalyses).where(eq(seoAnalyses.id, id));
}


// ============================================================================
// Alerts
// ============================================================================

export async function createAlert(data: InsertAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(alerts).values(data);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(alerts).where(eq(alerts.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created alert");
  
  return created[0];
}

export async function listAlerts(userId: number, filters?: { isRead?: "yes" | "no"; severity?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  let conditions = [eq(alerts.userId, userId)];
  
  if (filters?.isRead) {
    conditions.push(eq(alerts.isRead, filters.isRead));
  }
  
  if (filters?.severity) {
    conditions.push(eq(alerts.severity, filters.severity as any));
  }
  
  return db.select().from(alerts).where(and(...conditions)).orderBy(desc(alerts.createdAt));
}

export async function getAlertById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(alerts).where(eq(alerts.id, id)).limit(1);
  return result[0];
}

export async function markAlertAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alerts)
    .set({ isRead: "yes", readAt: new Date() })
    .where(eq(alerts.id, id));
}

export async function markAllAlertsAsRead(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alerts)
    .set({ isRead: "yes", readAt: new Date() })
    .where(and(eq(alerts.userId, userId), eq(alerts.isRead, "no")));
}

export async function resolveAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alerts)
    .set({ isResolved: "yes", resolvedAt: new Date() })
    .where(eq(alerts.id, id));
}

export async function deleteAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(alerts).where(eq(alerts.id, id));
}

export async function getUnreadAlertsCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  
  const result = await db.select({ count: sql<number>`count(*)` })
    .from(alerts)
    .where(and(eq(alerts.userId, userId), eq(alerts.isRead, "no")));
  return result[0]?.count || 0;
}


// ============================================================================
// Shares (Collaboration)
// ============================================================================

export async function createShare(data: InsertShare) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if already shared
  const existing = await db.select().from(shares)
    .where(and(
      eq(shares.ownerId, data.ownerId),
      eq(shares.sharedWithId, data.sharedWithId),
      eq(shares.resourceType, data.resourceType),
      eq(shares.resourceId, data.resourceId)
    )).limit(1);
  
  if (existing[0]) {
    // Update permission if already shared
    await db.update(shares)
      .set({ permission: data.permission })
      .where(eq(shares.id, existing[0].id));
    return existing[0];
  }
  
  const result = await db.insert(shares).values(data);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(shares).where(eq(shares.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created share");
  
  return created[0];
}

export async function listShares(userId: number, filters?: { resourceType?: string; asOwner?: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  let conditions = [];
  
  if (filters?.asOwner) {
    conditions.push(eq(shares.ownerId, userId));
  } else {
    conditions.push(eq(shares.sharedWithId, userId));
  }
  
  if (filters?.resourceType) {
    conditions.push(eq(shares.resourceType, filters.resourceType as any));
  }
  
  return db.select().from(shares).where(and(...conditions)).orderBy(desc(shares.createdAt));
}

export async function getShareById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(shares).where(eq(shares.id, id)).limit(1);
  return result[0];
}

export async function deleteShare(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(shares).where(eq(shares.id, id));
}

export async function checkSharePermission(userId: number, resourceType: string, resourceId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(shares)
    .where(and(
      eq(shares.sharedWithId, userId),
      eq(shares.resourceType, resourceType as any),
      eq(shares.resourceId, resourceId)
    )).limit(1);
  
  return result[0]?.permission || null;
}

// ============================================================================
// Comments
// ============================================================================

export async function createComment(data: InsertComment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(comments).values(data);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(comments).where(eq(comments.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created comment");
  
  return created[0];
}

export async function listComments(resourceType: string, resourceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.select().from(comments)
    .where(and(
      eq(comments.resourceType, resourceType as any),
      eq(comments.resourceId, resourceId)
    ))
    .orderBy(desc(comments.createdAt));
}

export async function updateComment(id: number, content: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(comments)
    .set({ content, updatedAt: new Date() })
    .where(eq(comments.id, id));
}

export async function deleteComment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(comments).where(eq(comments.id, id));
}


// ============ Activity Logs ============

export async function createActivityLog(data: InsertActivityLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(activityLogs).values(data);
  const insertedId = Number(result[0].insertId);
  
  const created = await db.select().from(activityLogs).where(eq(activityLogs.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Failed to retrieve created activity log");
  
  return created[0];
}

export async function getActivityLogsByResource(
  resourceType: string,
  resourceId: number,
  limit: number = 50
) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(activityLogs)
    .where(and(eq(activityLogs.resourceType, resourceType as any), eq(activityLogs.resourceId, resourceId)))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}

export async function getActivityLogsByUser(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.userId, userId))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}

export async function getActivityLogsByAction(
  action: string,
  limit: number = 50
) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.action, action as any))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}

export async function getRecentActivity(limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(activityLogs)
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}



// ========================================
// Búsqueda Global
// ========================================

export async function searchProjects(userId: number, searchTerm: string, limit: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.userId, userId),
        or(
          sql`LOWER(${projects.name}) LIKE ${searchTerm}`,
          sql`LOWER(${projects.description}) LIKE ${searchTerm}`
        )
      )
    )
    .limit(limit);
}

export async function searchTemplates(userId: number, searchTerm: string, limit: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(templates)
    .where(
      and(
        eq(templates.userId, userId),
        or(
          sql`LOWER(${templates.name}) LIKE ${searchTerm}`,
          sql`LOWER(${templates.description}) LIKE ${searchTerm}`
        )
      )
    )
    .limit(limit);
}

export async function searchAutomations(userId: number, searchTerm: string, limit: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(webAutomations)
    .where(
      and(
        eq(webAutomations.userId, userId),
        sql`LOWER(${webAutomations.name}) LIKE ${searchTerm}`
      )
    )
    .limit(limit);
}

export async function searchSeoAnalyses(userId: number, searchTerm: string, limit: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(seoAnalyses)
    .where(
      and(
        eq(seoAnalyses.userId, userId),
        sql`LOWER(${seoAnalyses.keyword}) LIKE ${searchTerm}`
      )
    )
    .limit(limit);
}


// ========================================
// RANK TRACKING HELPERS
// ========================================

export async function createRankTracking(data: InsertRankTracking) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(rankTracking).values(data);
  return result;
}

export async function getRankTrackingByKeyword(userId: number, keyword: string, limit: number = 30) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(rankTracking)
    .where(
      and(
        eq(rankTracking.userId, userId),
        eq(rankTracking.keyword, keyword)
      )
    )
    .orderBy(desc(rankTracking.createdAt))
    .limit(limit);
}

export async function getRankTrackingBySeoAnalysis(seoAnalysisId: number, limit: number = 30) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(rankTracking)
    .where(eq(rankTracking.seoAnalysisId, seoAnalysisId))
    .orderBy(desc(rankTracking.createdAt))
    .limit(limit);
}

export async function getRankTrackingByProject(projectId: number, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(rankTracking)
    .where(eq(rankTracking.projectId, projectId))
    .orderBy(desc(rankTracking.createdAt))
    .limit(limit);
}

export async function getLatestRankings(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  // Get latest ranking for each unique keyword
  return db
    .select()
    .from(rankTracking)
    .where(eq(rankTracking.userId, userId))
    .orderBy(desc(rankTracking.createdAt))
    .limit(limit);
}

// ========================================
// SITE AUDIT HELPERS
// ========================================

export async function createSiteAudit(data: InsertSiteAudit) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(siteAudits).values(data);
  return result;
}

export async function getSiteAuditById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const [result] = await db
    .select()
    .from(siteAudits)
    .where(eq(siteAudits.id, id))
    .limit(1);
  
  return result || null;
}

export async function getSiteAuditsByUser(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(siteAudits)
    .where(eq(siteAudits.userId, userId))
    .orderBy(desc(siteAudits.createdAt))
    .limit(limit);
}

export async function getSiteAuditsByProject(projectId: number, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(siteAudits)
    .where(eq(siteAudits.projectId, projectId))
    .orderBy(desc(siteAudits.createdAt))
    .limit(limit);
}

export async function updateSiteAudit(id: number, data: Partial<InsertSiteAudit>) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(siteAudits)
    .set(data)
    .where(eq(siteAudits.id, id));
  
  return getSiteAuditById(id);
}

// ========================================
// COMPETITOR HELPERS
// ========================================

export async function createCompetitor(data: InsertCompetitor) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(competitors).values(data);
  return result;
}

export async function getCompetitorById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const [result] = await db
    .select()
    .from(competitors)
    .where(eq(competitors.id, id))
    .limit(1);
  
  return result || null;
}

export async function getCompetitorsByUser(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(competitors)
    .where(
      and(
        eq(competitors.userId, userId),
        eq(competitors.status, "active")
      )
    )
    .orderBy(desc(competitors.overlapScore))
    .limit(limit);
}

export async function getCompetitorsByProject(projectId: number, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(competitors)
    .where(
      and(
        eq(competitors.projectId, projectId),
        eq(competitors.status, "active")
      )
    )
    .orderBy(desc(competitors.overlapScore))
    .limit(limit);
}

export async function updateCompetitor(id: number, data: Partial<InsertCompetitor>) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(competitors)
    .set(data)
    .where(eq(competitors.id, id));
  
  return getCompetitorById(id);
}

export async function deleteCompetitor(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(competitors)
    .set({ status: "archived" })
    .where(eq(competitors.id, id));
}

export async function getCompetitorByDomain(userId: number, domain: string) {
  const db = await getDb();
  if (!db) return null;
  
  const [result] = await db
    .select()
    .from(competitors)
    .where(
      and(
        eq(competitors.userId, userId),
        eq(competitors.domain, domain),
        eq(competitors.status, "active")
      )
    )
    .limit(1);
  
  return result || null;
}


// ========================================
// BACKLINK HELPERS
// ========================================

export async function createBacklink(data: InsertBacklink) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(backlinks).values(data);
  return result;
}

export async function getBacklinksByTargetUrl(userId: number, targetUrl: string, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(backlinks)
    .where(
      and(
        eq(backlinks.userId, userId),
        eq(backlinks.targetUrl, targetUrl)
      )
    )
    .orderBy(desc(backlinks.domainAuthority))
    .limit(limit);
}

export async function getBacklinksByProject(projectId: number, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(backlinks)
    .where(eq(backlinks.projectId, projectId))
    .orderBy(desc(backlinks.domainAuthority))
    .limit(limit);
}

export async function getBacklinksByUser(userId: number, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(backlinks)
    .where(eq(backlinks.userId, userId))
    .orderBy(desc(backlinks.createdAt))
    .limit(limit);
}

export async function getToxicBacklinks(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(backlinks)
    .where(
      and(
        eq(backlinks.userId, userId),
        eq(backlinks.isToxic, 1)
      )
    )
    .orderBy(desc(backlinks.spamScore))
    .limit(limit);
}

export async function updateBacklink(id: number, data: Partial<InsertBacklink>) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(backlinks)
    .set(data)
    .where(eq(backlinks.id, id));
}

// ========================================
// CONTENT ANALYSIS HELPERS
// ========================================

export async function createContentAnalysis(data: InsertContentAnalysis) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(contentAnalyses).values(data);
  return result;
}

export async function getContentAnalysisById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const [result] = await db
    .select()
    .from(contentAnalyses)
    .where(eq(contentAnalyses.id, id))
    .limit(1);
  
  return result || null;
}

export async function getContentAnalysesByUser(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(contentAnalyses)
    .where(eq(contentAnalyses.userId, userId))
    .orderBy(desc(contentAnalyses.createdAt))
    .limit(limit);
}

export async function getContentAnalysesByProject(projectId: number, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(contentAnalyses)
    .where(eq(contentAnalyses.projectId, projectId))
    .orderBy(desc(contentAnalyses.createdAt))
    .limit(limit);
}

export async function updateContentAnalysis(id: number, data: Partial<InsertContentAnalysis>) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(contentAnalyses)
    .set(data)
    .where(eq(contentAnalyses.id, id));
  
  return getContentAnalysisById(id);
}

// ========================================
// COMPETITOR KEYWORDS HELPERS
// ========================================

export async function createCompetitorKeyword(data: InsertCompetitorKeyword) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  const [result] = await db.insert(competitorKeywords).values(data);
  return result;
}

export async function getCompetitorKeywordsByCompetitor(competitorId: number, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(competitorKeywords)
    .where(eq(competitorKeywords.competitorId, competitorId))
    .orderBy(desc(competitorKeywords.searchVolume))
    .limit(limit);
}

export async function getKeywordGaps(userId: number, competitorId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(competitorKeywords)
    .where(
      and(
        eq(competitorKeywords.userId, userId),
        eq(competitorKeywords.competitorId, competitorId),
        eq(competitorKeywords.isGap, 1)
      )
    )
    .orderBy(desc(competitorKeywords.opportunityScore))
    .limit(limit);
}

export async function updateCompetitorKeyword(id: number, data: Partial<InsertCompetitorKeyword>) {
  const db = await getDb();
  if (!db) throw new Error("Database connection not available");
  
  await db
    .update(competitorKeywords)
    .set(data)
    .where(eq(competitorKeywords.id, id));
}


// ============ SYSTEM IMPROVEMENTS HELPERS (SOLO CREADOR) ============

export async function createSystemImprovement(improvement: InsertSystemImprovement): Promise<SystemImprovement | null> {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(systemImprovements).values(improvement).$returningId();
  if (!result?.id) return null;
  return getSystemImprovementById(result.id);
}

export async function getSystemImprovementById(id: number): Promise<SystemImprovement | null> {
  const db = await getDb();
  if (!db) return null;
  const [improvement] = await db.select().from(systemImprovements).where(eq(systemImprovements.id, id)).limit(1);
  return improvement || null;
}

export async function getSystemImprovementsByCreator(creatorId: string): Promise<SystemImprovement[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(systemImprovements)
    .where(eq(systemImprovements.creatorId, creatorId))
    .orderBy(desc(systemImprovements.createdAt));
}

export async function getSystemImprovementsByStatus(status: string): Promise<SystemImprovement[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(systemImprovements)
    .where(eq(systemImprovements.status, status))
    .orderBy(desc(systemImprovements.createdAt));
}

export async function updateSystemImprovement(id: number, updates: Partial<InsertSystemImprovement>): Promise<SystemImprovement | null> {
  const db = await getDb();
  if (!db) return null;
  await db.update(systemImprovements).set(updates).where(eq(systemImprovements.id, id));
  return getSystemImprovementById(id);
}

export async function deleteSystemImprovement(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  await db.delete(systemImprovements).where(eq(systemImprovements.id, id));
  return true;
}

// ============ IMPROVEMENT LOGS HELPERS ============

export async function createImprovementLog(log: InsertImprovementLog): Promise<ImprovementLog | null> {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(improvementLogs).values(log).$returningId();
  if (!result?.id) return null;
  const [newLog] = await db.select().from(improvementLogs).where(eq(improvementLogs.id, result.id)).limit(1);
  return newLog || null;
}

export async function getImprovementLogsByImprovementId(improvementId: number): Promise<ImprovementLog[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(improvementLogs)
    .where(eq(improvementLogs.improvementId, improvementId))
    .orderBy(improvementLogs.timestamp);
}

export async function getImprovementLogsByType(improvementId: number, logType: string): Promise<ImprovementLog[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(improvementLogs)
    .where(and(
      eq(improvementLogs.improvementId, improvementId),
      eq(improvementLogs.logType, logType)
    ))
    .orderBy(improvementLogs.timestamp);
}


// ============================================
// AI GENERATED CONTENT HELPERS
// ============================================

export async function createAIGeneratedContent(data: InsertAIGeneratedContent) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(aiGeneratedContent).values(data);
  const insertId = Number(result[0].insertId);
  return await getAIGeneratedContentById(insertId);
}

export async function getAIGeneratedContentById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(aiGeneratedContent).where(eq(aiGeneratedContent.id, id));
  return result[0] || null;
}

export async function getAIGeneratedContentByUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  return await db.select().from(aiGeneratedContent)
    .where(eq(aiGeneratedContent.userId, userId))
    .orderBy(desc(aiGeneratedContent.createdAt));
}

export async function updateAIGeneratedContent(id: number, data: Partial<InsertAIGeneratedContent>) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.update(aiGeneratedContent).set(data).where(eq(aiGeneratedContent.id, id));
  return await getAIGeneratedContentById(id);
}

export async function deleteAIGeneratedContent(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.delete(aiGeneratedContent).where(eq(aiGeneratedContent.id, id));
}

// ============================================
// CONTENT BRIEF HELPERS
// ============================================

export async function createContentBrief(data: InsertContentBrief) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(contentBriefs).values(data);
  const insertId = Number(result[0].insertId);
  return await getContentBriefById(insertId);
}

export async function getContentBriefById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(contentBriefs).where(eq(contentBriefs.id, id));
  return result[0] || null;
}

export async function getContentBriefsByUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  return await db.select().from(contentBriefs)
    .where(eq(contentBriefs.userId, userId))
    .orderBy(desc(contentBriefs.createdAt));
}

export async function updateContentBrief(id: number, data: Partial<InsertContentBrief>) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.update(contentBriefs).set(data).where(eq(contentBriefs.id, id));
  return await getContentBriefById(id);
}

export async function deleteContentBrief(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.delete(contentBriefs).where(eq(contentBriefs.id, id));
}

// ============================================
// KEYWORD GAP HELPERS
// ============================================

export async function createKeywordGap(data: InsertKeywordGap) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(keywordGaps).values(data);
  const insertId = Number(result[0].insertId);
  return await getKeywordGapById(insertId);
}

export async function getKeywordGapById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(keywordGaps).where(eq(keywordGaps.id, id));
  return result[0] || null;
}

export async function getKeywordGapsByUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  return await db.select().from(keywordGaps)
    .where(eq(keywordGaps.userId, userId))
    .orderBy(desc(keywordGaps.createdAt));
}

export async function getKeywordGapsByCompetitor(competitorDomain: string) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  return await db.select().from(keywordGaps)
    .where(eq(keywordGaps.competitorDomain, competitorDomain))
    .orderBy(desc(keywordGaps.createdAt));
}

export async function deleteKeywordGap(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.delete(keywordGaps).where(eq(keywordGaps.id, id));
}

// ============================================
// NOABOT CRAWL HELPERS
// ============================================

export async function createNoaBotCrawl(data: InsertNoaBotCrawl) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(noabotCrawls).values(data);
  return { insertId: Number(result[0].insertId) };
}

export async function updateNoaBotCrawl(id: number, data: Partial<InsertNoaBotCrawl>) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.update(noabotCrawls).set(data).where(eq(noabotCrawls.id, id));
}

export async function getNoaBotCrawlById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(noabotCrawls).where(eq(noabotCrawls.id, id));
  return result[0] || null;
}

export async function getNoaBotCrawlsByUser(userId: number, projectId?: number, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const conditions = [eq(noabotCrawls.userId, userId)];
  if (projectId) conditions.push(eq(noabotCrawls.projectId, projectId));
  return await db.select().from(noabotCrawls)
    .where(and(...conditions))
    .orderBy(desc(noabotCrawls.createdAt))
    .limit(limit);
}

// ============================================
// NOABOT EXTRACTION HELPERS
// ============================================

export async function createNoaBotExtraction(data: InsertNoaBotExtraction) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(noabotExtractions).values(data);
  return { insertId: Number(result[0].insertId) };
}

export async function getNoaBotExtractionsByUser(userId: number, projectId?: number, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const conditions = [eq(noabotExtractions.userId, userId)];
  if (projectId) conditions.push(eq(noabotExtractions.projectId, projectId));
  return await db.select().from(noabotExtractions)
    .where(and(...conditions))
    .orderBy(desc(noabotExtractions.createdAt))
    .limit(limit);
}

// ============================================
// NOABOT MONITOR HELPERS
// ============================================

export async function createNoaBotMonitor(data: InsertNoaBotMonitor) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(noabotMonitors).values(data);
  return { insertId: Number(result[0].insertId) };
}

export async function updateNoaBotMonitor(id: number, data: Partial<InsertNoaBotMonitor>) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.update(noabotMonitors).set(data).where(eq(noabotMonitors.id, id));
}

export async function getNoaBotMonitorById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(noabotMonitors).where(eq(noabotMonitors.id, id));
  return result[0] || null;
}

export async function getNoaBotMonitorsByUser(userId: number, projectId?: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const conditions = [eq(noabotMonitors.userId, userId), eq(noabotMonitors.status, 'active')];
  if (projectId) conditions.push(eq(noabotMonitors.projectId, projectId));
  return await db.select().from(noabotMonitors)
    .where(and(...conditions))
    .orderBy(desc(noabotMonitors.createdAt));
}

export async function deleteNoaBotMonitor(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.update(noabotMonitors).set({ status: 'deleted' }).where(eq(noabotMonitors.id, id));
}

// ============================================
// NOABOT MONITOR ALERT HELPERS
// ============================================

export async function createNoaBotMonitorAlert(data: InsertNoaBotMonitorAlert) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(noabotMonitorAlerts).values(data);
  return { insertId: Number(result[0].insertId) };
}

export async function getNoaBotMonitorAlertsByUser(userId: number, monitorId?: number, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const conditions = [eq(noabotMonitorAlerts.userId, userId)];
  if (monitorId) conditions.push(eq(noabotMonitorAlerts.monitorId, monitorId));
  return await db.select().from(noabotMonitorAlerts)
    .where(and(...conditions))
    .orderBy(desc(noabotMonitorAlerts.createdAt))
    .limit(limit);
}

// ============================================
// NOABOT ANALYSIS HELPERS
// ============================================

export async function createNoaBotAnalysis(data: InsertNoaBotAnalysis) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.insert(noabotAnalyses).values(data);
  return { insertId: Number(result[0].insertId) };
}

export async function getNoaBotAnalysesByUser(userId: number, projectId?: number, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const conditions = [eq(noabotAnalyses.userId, userId)];
  if (projectId) conditions.push(eq(noabotAnalyses.projectId, projectId));
  return await db.select().from(noabotAnalyses)
    .where(and(...conditions))
    .orderBy(desc(noabotAnalyses.createdAt))
    .limit(limit);
}

// ============================================
// GOOGLE TOKENS HELPERS
// ============================================

export async function saveGoogleTokens(data: { userId: number } & Omit<InsertGoogleToken, 'id'>) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');

  // Upsert - actualizar si existe, insertar si no
  const existing = await getGoogleTokensByUser(data.userId);
  if (existing) {
    await db.update(googleTokens).set({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresAt: data.expiresAt,
      scope: data.scope,
    }).where(eq(googleTokens.userId, data.userId));
  } else {
    await db.insert(googleTokens).values(data);
  }
}

export async function getGoogleTokensByUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  const result = await db.select().from(googleTokens).where(eq(googleTokens.userId, userId));
  return result[0] || null;
}

export async function deleteGoogleTokens(userId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not initialized');
  await db.delete(googleTokens).where(eq(googleTokens.userId, userId));
}
