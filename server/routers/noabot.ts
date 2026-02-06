/**
 * NoaBot Router - Endpoints para web scraping inteligente
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const noabotRouter = router({
  // ============ CRAWLING ============
  crawl: protectedProcedure
    .input(
      z.object({
        url: z.string().url(),
        projectId: z.number().optional(),
        config: z
          .object({
            maxPages: z.number().min(1).max(500).optional(),
            maxDepth: z.number().min(1).max(10).optional(),
            delay: z.number().min(0).max(10000).optional(),
            respectRobotsTxt: z.boolean().optional(),
            extractImages: z.boolean().optional(),
            extractLinks: z.boolean().optional(),
            extractMetadata: z.boolean().optional(),
            executeJavaScript: z.boolean().optional(),
            screenshotPages: z.boolean().optional(),
            includePatterns: z.array(z.string()).optional(),
            excludePatterns: z.array(z.string()).optional(),
          })
          .optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { runCrawl } = await import("../services/noabot");

      // Crear registro en BD
      const crawlRecord = await db.createNoaBotCrawl({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        startUrl: input.url,
        config: input.config ? JSON.stringify(input.config) : null,
        status: "running",
      });

      try {
        const result = await runCrawl(input.url, input.config);

        await db.updateNoaBotCrawl(crawlRecord.insertId, {
          status: result.success ? "completed" : "failed",
          totalPages: result.totalPages,
          pagesData: JSON.stringify(result.pagesData.slice(0, 100)), // Limitar para BD
          sitemap: JSON.stringify(result.sitemapGenerated),
          stats: JSON.stringify(result.stats),
          errors: result.errors.length > 0 ? JSON.stringify(result.errors) : null,
          completedAt: new Date(),
        });

        return {
          id: crawlRecord.insertId,
          ...result,
        };
      } catch (error) {
        await db.updateNoaBotCrawl(crawlRecord.insertId, {
          status: "failed",
          errors: JSON.stringify([
            { url: input.url, error: error instanceof Error ? error.message : "Unknown" },
          ]),
          completedAt: new Date(),
        });
        throw error;
      }
    }),

  getCrawls: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNoaBotCrawlsByUser(ctx.user.id, input.projectId, input.limit);
    }),

  getCrawl: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getNoaBotCrawlById(input.id);
    }),

  // ============ DATA EXTRACTION ============
  extract: protectedProcedure
    .input(
      z.object({
        urls: z.union([z.string().url(), z.array(z.string().url())]),
        projectId: z.number().optional(),
        extractType: z.enum(["auto", "products", "articles", "contact"]).optional(),
        schema: z
          .object({
            name: z.string(),
            description: z.string(),
            fields: z.array(
              z.object({
                name: z.string(),
                type: z.enum([
                  "string",
                  "number",
                  "boolean",
                  "array",
                  "object",
                  "date",
                  "url",
                  "email",
                  "phone",
                ]),
                description: z.string(),
                required: z.boolean().optional(),
                selector: z.string().optional(),
              })
            ),
          })
          .optional(),
        executeJavaScript: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { extractStructuredData } = await import("../services/noabot");

      const results = await extractStructuredData(input.urls, input.schema, {
        executeJavaScript: input.executeJavaScript,
        extractType: input.extractType,
      });

      // Guardar cada extracción
      for (const result of results) {
        await db.createNoaBotExtraction({
          userId: ctx.user.id,
          projectId: input.projectId || null,
          url: result.url,
          schema: result.schema,
          data: JSON.stringify(result.data),
          confidence: result.confidence,
          status: result.success ? "completed" : "failed",
          errors: result.errors ? JSON.stringify(result.errors) : null,
        });
      }

      return results;
    }),

  getExtractions: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNoaBotExtractionsByUser(ctx.user.id, input.projectId, input.limit);
    }),

  // ============ SITE MONITORING ============
  createMonitor: protectedProcedure
    .input(
      z.object({
        url: z.string().url(),
        name: z.string(),
        projectId: z.number().optional(),
        checkInterval: z.number().min(5).max(1440).default(60), // minutos
        selectors: z.array(z.string()).optional(),
        ignoreSelectors: z.array(z.string()).optional(),
        notifyOnChange: z.boolean().default(true),
        trackPrices: z.boolean().optional(),
        trackContent: z.boolean().optional(),
        trackAvailability: z.boolean().optional(),
        keywords: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createNoaBotMonitor({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        url: input.url,
        name: input.name,
        checkInterval: input.checkInterval,
        config: JSON.stringify({
          selectors: input.selectors,
          ignoreSelectors: input.ignoreSelectors,
          notifyOnChange: input.notifyOnChange,
          trackPrices: input.trackPrices,
          trackContent: input.trackContent,
          trackAvailability: input.trackAvailability,
          keywords: input.keywords,
        }),
        status: "active",
      });
    }),

  checkMonitor: protectedProcedure
    .input(z.object({ monitorId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const { monitorSite } = await import("../services/noabot");

      const monitor = await db.getNoaBotMonitorById(input.monitorId);
      if (!monitor) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Monitor no encontrado" });
      }

      const config = monitor.config ? (typeof monitor.config === 'string' ? JSON.parse(monitor.config) : monitor.config) : {};
      const lastSnapshot = monitor.lastSnapshot ? (typeof monitor.lastSnapshot === 'string' ? JSON.parse(monitor.lastSnapshot) : monitor.lastSnapshot) : undefined;

      const result = await monitorSite(
        {
          url: monitor.url,
          name: monitor.name,
          checkInterval: monitor.checkInterval,
          ...config,
        },
        lastSnapshot
      );

      // Actualizar monitor
      await db.updateNoaBotMonitor(input.monitorId, {
        lastSnapshot: JSON.stringify(result.currentSnapshot),
        lastChecked: new Date(),
        changesDetected: result.hasChanges ? (monitor.changesDetected || 0) + 1 : monitor.changesDetected,
      });

      // Guardar alerta si hay cambios
      if (result.hasChanges && result.changes.length > 0) {
        await db.createNoaBotMonitorAlert({
          monitorId: input.monitorId,
          userId: ctx.user.id,
          changes: JSON.stringify(result.changes),
          severity: result.changes.some((c) => c.severity === "high")
            ? "high"
            : result.changes.some((c) => c.severity === "medium")
              ? "medium"
              : "low",
        });
      }

      return result;
    }),

  getMonitors: protectedProcedure
    .input(z.object({ projectId: z.number().optional() }))
    .query(async ({ input, ctx }) => {
      return db.getNoaBotMonitorsByUser(ctx.user.id, input.projectId);
    }),

  getMonitorAlerts: protectedProcedure
    .input(
      z.object({
        monitorId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNoaBotMonitorAlertsByUser(ctx.user.id, input.monitorId, input.limit);
    }),

  deleteMonitor: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteNoaBotMonitor(input.id);
      return { success: true };
    }),

  // ============ CONTENT ANALYSIS ============
  analyzeSite: protectedProcedure
    .input(
      z.object({
        url: z.string().url(),
        projectId: z.number().optional(),
        depth: z.number().min(1).max(5).optional(),
        maxPages: z.number().min(1).max(50).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { analyzeSiteContent } = await import("../services/noabot");

      const result = await analyzeSiteContent(input.url, {
        depth: input.depth,
        maxPages: input.maxPages,
      });

      // Guardar análisis
      await db.createNoaBotAnalysis({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        url: input.url,
        contentType: result.mainPage.contentType,
        language: result.mainPage.language,
        sentiment: result.mainPage.sentiment,
        qualityScore: result.mainPage.quality.score,
        topics: JSON.stringify(result.siteOverview.mainTopics),
        summary: result.mainPage.summary,
        fullAnalysis: JSON.stringify(result),
      });

      return result;
    }),

  // ============ EXPORT ============
  exportCrawl: protectedProcedure
    .input(
      z.object({
        crawlId: z.number(),
        format: z.enum(["json", "csv", "xml", "sitemap"]),
      })
    )
    .query(async ({ input }) => {
      const { exportCrawlData } = await import("../services/noabot");

      const crawl = await db.getNoaBotCrawlById(input.crawlId);
      if (!crawl) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Crawl no encontrado" });
      }

      const crawlResult = {
        success: crawl.status === "completed",
        startUrl: crawl.startUrl,
        totalPages: crawl.totalPages || 0,
        pagesData: crawl.pagesData ? (typeof crawl.pagesData === 'string' ? JSON.parse(crawl.pagesData) : crawl.pagesData) : [],
        sitemapGenerated: crawl.sitemap ? (typeof crawl.sitemap === 'string' ? JSON.parse(crawl.sitemap) : crawl.sitemap) : [],
        errors: crawl.errors ? (typeof crawl.errors === 'string' ? JSON.parse(crawl.errors) : crawl.errors) : [],
        stats: crawl.stats ? (typeof crawl.stats === 'string' ? JSON.parse(crawl.stats) : crawl.stats) : {},
      };

      const exported = await exportCrawlData(crawlResult as any, input.format);

      return {
        content: exported,
        format: input.format,
        filename: `crawl-${crawl.id}.${input.format === "sitemap" ? "xml" : input.format}`,
      };
    }),
});
