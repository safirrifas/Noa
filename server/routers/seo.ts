import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";
import * as seoService from "../services/seo";

export const seoRouter = router({
  // ============ KEYWORD ANALYSIS ============
  analyze: protectedProcedure
    .input(
      z.object({
        keyword: z.string().min(1).max(500),
        targetUrl: z.string().optional(),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { analyzeKeyword } = await import("../services/seo");

      const analysis = await db.createSeoAnalysis({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        keyword: input.keyword,
        status: "processing",
      });

      try {
        const result = await analyzeKeyword(input.keyword, input.targetUrl);

        if (!result.success) {
          await db.updateSeoAnalysis(analysis.id, {
            status: "failed",
            errorMessage: result.error || "Analysis failed",
          });
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: result.error || "Analysis failed",
          });
        }

        await db.updateSeoAnalysis(analysis.id, {
          status: "completed",
          searchVolume: result.searchVolume || null,
          competition: result.competition || null,
          cpc: result.cpc || null,
          trend: result.trend || null,
          trendData: result.trendData ? JSON.stringify(result.trendData) : null,
          ranking: result.ranking || null,
          relatedKeywords: result.relatedKeywords ? JSON.stringify(result.relatedKeywords) : null,
          suggestions: result.suggestions ? JSON.stringify(result.suggestions) : null,
          metrics: result.metrics ? JSON.stringify(result.metrics) : null,
        });

        return {
          id: analysis.id,
          ...result,
        };
      } catch (error) {
        await db.updateSeoAnalysis(analysis.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });
        throw error;
      }
    }),

  compare: protectedProcedure
    .input(
      z.object({
        keywords: z.array(z.string()).min(1).max(10),
      })
    )
    .mutation(async ({ input }) => {
      const { compareKeywords } = await import("../services/seo");
      return compareKeywords(input.keywords);
    }),

  suggestions: protectedProcedure
    .input(
      z.object({
        seedKeyword: z.string().min(1),
        count: z.number().min(1).max(20).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { getKeywordSuggestions } = await import("../services/seo");
      return getKeywordSuggestions(input.seedKeyword, input.count);
    }),

  list: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getSeoAnalysesByUserId(ctx.user.id, input.projectId);
    }),

  get: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.getSeoAnalysisById(input.id);
    }),

  delete: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.deleteSeoAnalysis(input.id);
      return { success: true };
    }),

  exportPdf: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      const analysis = await db.getSeoAnalysisById(input.id);
      if (!analysis) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Analysis not found" });
      }

      const { prepareSeoReportData, formatReportData } = await import("../services/pdfGenerator");

      const reportData = prepareSeoReportData({
        keyword: analysis.keyword,
        searchVolume: analysis.searchVolume,
        competition: analysis.competition,
        cpc: analysis.cpc,
        trend: analysis.trend,
        ranking: analysis.ranking,
        trendData: analysis.trendData ? JSON.parse(analysis.trendData) : null,
        relatedKeywords: analysis.relatedKeywords ? JSON.parse(analysis.relatedKeywords) : null,
        suggestions: analysis.suggestions ? JSON.parse(analysis.suggestions) : null,
        metrics: analysis.metrics ? JSON.parse(analysis.metrics) : null,
      });

      return {
        reportData,
        textContent: formatReportData(reportData),
      };
    }),

  // ============ RANK TRACKING ============
  trackRanking: protectedProcedure
    .input(
      z.object({
        seoAnalysisId: z.number().optional(),
        keyword: z.string().min(1).max(500),
        url: z.string().optional(),
        projectId: z.number().optional(),
        location: z.string().optional(),
        device: z.enum(["desktop", "mobile"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { trackKeywordRanking } = await import("../services/seo");

      const rankingData = await trackKeywordRanking({
        keyword: input.keyword,
        url: input.url,
        location: input.location,
        device: input.device,
      });

      const trackingRecord = await db.createRankTracking({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        seoAnalysisId: input.seoAnalysisId || null,
        keyword: input.keyword,
        url: input.url || null,
        position: rankingData.position,
        previousPosition: rankingData.previousPosition || null,
        searchEngine: "google",
        location: input.location || "US",
        device: input.device || "desktop",
        visibilityScore: rankingData.visibilityScore || null,
        serpFeatures: rankingData.serpFeatures ? JSON.stringify(rankingData.serpFeatures) : null,
        competitorPositions: rankingData.competitorPositions
          ? JSON.stringify(rankingData.competitorPositions)
          : null,
      });

      return {
        id: trackingRecord.insertId,
        ...rankingData,
      };
    }),

  getRankings: protectedProcedure
    .input(
      z.object({
        keyword: z.string().optional(),
        seoAnalysisId: z.number().optional(),
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (input.keyword) {
        return db.getRankTrackingByKeyword(ctx.user.id, input.keyword, input.limit);
      } else if (input.seoAnalysisId) {
        return db.getRankTrackingBySeoAnalysis(input.seoAnalysisId, input.limit);
      } else if (input.projectId) {
        return db.getRankTrackingByProject(input.projectId, input.limit);
      } else {
        return db.getLatestRankings(ctx.user.id, input.limit || 50);
      }
    }),

  // ============ SITE AUDIT ============
  runAudit: protectedProcedure
    .input(
      z.object({
        url: z.string().url(),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { runSiteAudit } = await import("../services/seo");

      const audit = await db.createSiteAudit({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        url: input.url,
        status: "processing",
        crawlStatus: "pending",
      });

      try {
        const auditResults = await runSiteAudit(input.url);

        if (!auditResults.success) {
          await db.updateSiteAudit(audit.insertId, {
            status: "failed",
            errorMessage: auditResults.error || "Audit failed",
          });
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: auditResults.error || "Audit failed",
          });
        }

        await db.updateSiteAudit(audit.insertId, {
          status: "completed",
          crawlStatus: "completed",
          score: auditResults.score,
          errors404: auditResults.errors404 || 0,
          errors500: auditResults.errors500 || 0,
          redirects301: auditResults.redirects301 || 0,
          redirects302: auditResults.redirects302 || 0,
          missingTitles: auditResults.missingTitles || 0,
          duplicateTitles: auditResults.duplicateTitles || 0,
          missingMetaDescriptions: auditResults.missingMetaDescriptions || 0,
          duplicateMetaDescriptions: auditResults.duplicateMetaDescriptions || 0,
          missingH1: auditResults.missingH1 || 0,
          missingAltText: auditResults.missingAltText || 0,
          loadTime: auditResults.loadTime || null,
          firstContentfulPaint: auditResults.firstContentfulPaint || null,
          largestContentfulPaint: auditResults.largestContentfulPaint || null,
          cumulativeLayoutShift: auditResults.cumulativeLayoutShift || null,
          thinContent: auditResults.thinContent || 0,
          duplicateContent: auditResults.duplicateContent || 0,
          brokenLinks: auditResults.brokenLinks || 0,
          httpsEnabled: auditResults.httpsEnabled ? 1 : 0,
          mobileFriendly: auditResults.mobileFriendly ? 1 : 0,
          structuredDataValid: auditResults.structuredDataValid ? 1 : 0,
          robotsTxtValid: auditResults.robotsTxtValid ? 1 : 0,
          sitemapValid: auditResults.sitemapValid ? 1 : 0,
          issues: auditResults.issues ? JSON.stringify(auditResults.issues) : null,
          recommendations: auditResults.recommendations
            ? JSON.stringify(auditResults.recommendations)
            : null,
          pagesAnalyzed: auditResults.pagesAnalyzed || 0,
          completedAt: new Date(),
        });

        return {
          id: audit.insertId,
          ...auditResults,
        };
      } catch (error) {
        await db.updateSiteAudit(audit.insertId, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });
        throw error;
      }
    }),

  getAudits: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (input.projectId) {
        return db.getSiteAuditsByProject(input.projectId, input.limit);
      } else {
        return db.getSiteAuditsByUser(ctx.user.id, input.limit || 50);
      }
    }),

  getAuditById: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.getSiteAuditById(input.id);
    }),

  // ============ COMPETITOR ANALYSIS ============
  discoverCompetitors: protectedProcedure
    .input(
      z.object({
        domain: z.string().min(1),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { discoverCompetitors } = await import("../services/seo");

      const competitors = await discoverCompetitors(input.domain);

      const savedCompetitors = [];
      for (const comp of competitors) {
        const existing = await db.getCompetitorByDomain(ctx.user.id, comp.domain);

        if (existing) {
          await db.updateCompetitor(existing.id, {
            overlapScore: comp.overlapScore,
            commonKeywords: comp.commonKeywords,
            marketShare: comp.marketShare,
            organicTraffic: comp.organicTraffic,
            domainAuthority: comp.domainAuthority,
            backlinks: comp.backlinks,
            referringDomains: comp.referringDomains,
            topKeywords: comp.topKeywords ? JSON.stringify(comp.topKeywords) : null,
            lastAnalyzed: new Date(),
          });
          savedCompetitors.push(existing);
        } else {
          const newComp = await db.createCompetitor({
            userId: ctx.user.id,
            projectId: input.projectId || null,
            domain: comp.domain,
            name: comp.name || comp.domain,
            overlapScore: comp.overlapScore || null,
            commonKeywords: comp.commonKeywords || null,
            marketShare: comp.marketShare || null,
            organicTraffic: comp.organicTraffic || null,
            paidTraffic: comp.paidTraffic || null,
            domainAuthority: comp.domainAuthority || null,
            backlinks: comp.backlinks || null,
            referringDomains: comp.referringDomains || null,
            topKeywords: comp.topKeywords ? JSON.stringify(comp.topKeywords) : null,
            keywordGaps: comp.keywordGaps ? JSON.stringify(comp.keywordGaps) : null,
            topPages: comp.topPages ? JSON.stringify(comp.topPages) : null,
            contentStrategy: comp.contentStrategy ? JSON.stringify(comp.contentStrategy) : null,
            lastAnalyzed: new Date(),
            status: "active",
          });
          savedCompetitors.push({ id: newComp.insertId, ...comp });
        }
      }

      return savedCompetitors;
    }),

  getCompetitors: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (input.projectId) {
        return db.getCompetitorsByProject(input.projectId, input.limit);
      } else {
        return db.getCompetitorsByUser(ctx.user.id, input.limit || 50);
      }
    }),

  getCompetitorById: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.getCompetitorById(input.id);
    }),

  deleteCompetitor: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.deleteCompetitor(input.id);
      return { success: true };
    }),

  // ============ BACKLINK ANALYSIS ============
  analyzeBacklinks: protectedProcedure
    .input(
      z.object({
        targetUrl: z.string().url(),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const analysis = await seoService.analyzeBacklinks(input.targetUrl, ctx.user.id);

      const now = new Date();
      for (const backlink of analysis.backlinks) {
        await db.createBacklink({
          userId: ctx.user.id,
          projectId: input.projectId || null,
          targetUrl: input.targetUrl,
          sourceUrl: backlink.sourceUrl,
          sourceDomain: backlink.sourceDomain,
          anchorText: backlink.anchorText,
          linkType: backlink.linkType,
          domainAuthority: backlink.domainAuthority,
          pageAuthority: backlink.pageAuthority,
          trustScore: backlink.trustScore,
          spamScore: backlink.spamScore,
          isInternal: backlink.isInternal,
          isToxic: backlink.isToxic,
          linkPosition: backlink.linkPosition,
          status: backlink.status,
          firstSeen: now,
          lastSeen: now,
        });
      }

      return analysis;
    }),

  getBacklinks: protectedProcedure
    .input(
      z.object({
        targetUrl: z.string().optional(),
        projectId: z.number().optional(),
        limit: z.number().min(1).max(200).optional().default(100),
      })
    )
    .query(async ({ ctx, input }) => {
      if (input.targetUrl) {
        return db.getBacklinksByTargetUrl(ctx.user.id, input.targetUrl, input.limit);
      } else if (input.projectId) {
        return db.getBacklinksByProject(input.projectId, input.limit);
      } else {
        return db.getBacklinksByUser(ctx.user.id, input.limit);
      }
    }),

  getToxicBacklinks: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).optional().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      return db.getToxicBacklinks(ctx.user.id, input.limit);
    }),

  // ============ CONTENT ANALYSIS ============
  analyzeContent: protectedProcedure
    .input(
      z.object({
        content: z.string().min(1),
        targetKeyword: z.string().min(1).max(500),
        url: z.string().optional(),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await db.createContentAnalysis({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        url: input.url || null,
        content: input.content,
        targetKeyword: input.targetKeyword,
        status: "processing",
      });

      const analysisId = result.insertId;

      try {
        const analysis = await seoService.analyzeContent(
          input.content,
          input.targetKeyword,
          input.url
        );

        await db.updateContentAnalysis(analysisId, {
          overallScore: analysis.overallScore,
          keywordOptimization: analysis.keywordOptimization,
          readabilityScore: analysis.readabilityScore,
          contentQuality: analysis.contentQuality,
          wordCount: analysis.wordCount,
          sentenceCount: analysis.sentenceCount,
          paragraphCount: analysis.paragraphCount,
          headingCount: analysis.headingCount,
          imageCount: analysis.imageCount,
          linkCount: analysis.linkCount,
          keywordDensity: analysis.keywordDensity,
          keywordFrequency: analysis.keywordFrequency,
          lsiKeywords: JSON.stringify(analysis.lsiKeywords),
          fleschReadingEase: analysis.fleschReadingEase,
          avgWordsPerSentence: analysis.avgWordsPerSentence,
          avgSyllablesPerWord: analysis.avgSyllablesPerWord,
          suggestions: JSON.stringify(analysis.suggestions),
          missingElements: JSON.stringify(analysis.missingElements),
          competitorComparison: JSON.stringify(analysis.competitorComparison),
          status: "completed",
          completedAt: new Date(),
        });

        return await db.getContentAnalysisById(analysisId);
      } catch (error) {
        await db.updateContentAnalysis(analysisId, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });
        throw error;
      }
    }),

  getContentAnalyses: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).optional().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      if (input.projectId) {
        return db.getContentAnalysesByProject(input.projectId, input.limit);
      } else {
        return db.getContentAnalysesByUser(ctx.user.id, input.limit);
      }
    }),

  getContentAnalysis: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.getContentAnalysisById(input.id);
    }),

  // ============ COMPETITOR KEYWORDS ============
  analyzeCompetitorKeywords: protectedProcedure
    .input(
      z.object({
        competitorId: z.number(),
        competitorDomain: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const analysis = await seoService.analyzeCompetitorKeywords(
        input.competitorDomain,
        ctx.user.id
      );

      for (const kw of analysis.keywords) {
        await db.createCompetitorKeyword({
          userId: ctx.user.id,
          competitorId: input.competitorId,
          keyword: kw.keyword,
          position: kw.position,
          previousPosition: kw.previousPosition,
          searchVolume: kw.searchVolume,
          difficulty: kw.difficulty,
          estimatedTraffic: kw.estimatedTraffic,
          url: kw.url,
          isGap: kw.isGap,
          ourPosition: kw.ourPosition,
          opportunityScore: kw.opportunityScore,
        });
      }

      return analysis;
    }),

  getCompetitorKeywords: protectedProcedure
    .input(
      z.object({
        competitorId: z.number(),
        limit: z.number().min(1).max(200).optional().default(100),
      })
    )
    .query(async ({ input }) => {
      return db.getCompetitorKeywordsByCompetitor(input.competitorId, input.limit);
    }),

  getKeywordGaps: protectedProcedure
    .input(
      z.object({
        competitorId: z.number(),
        limit: z.number().min(1).max(100).optional().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      return db.getKeywordGaps(ctx.user.id, input.competitorId, input.limit);
    }),

  // ============ AI WRITING ASSISTANT ============
  generateContent: protectedProcedure
    .input(
      z.object({
        topic: z.string(),
        targetKeyword: z.string(),
        contentType: z.enum(["blog_post", "product_description", "landing_page", "meta_description"]),
        tone: z.enum(["professional", "casual", "friendly", "authoritative"]),
        wordCount: z.number().min(50).max(5000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await seoService.generateSeoContent({
        ...input,
        userId: ctx.user.id,
      });

      const saved = await db.createAIGeneratedContent({
        userId: ctx.user.id,
        prompt: `Generate ${input.contentType} about "${input.topic}" targeting "${input.targetKeyword}" in ${input.tone} tone (${input.wordCount} words)`,
        contentType: input.contentType,
        targetKeyword: input.targetKeyword,
        tone: input.tone,
        wordCount: input.wordCount,
        generatedText: `# ${result.title}\n\n${result.metaDescription}\n\n${result.content}`,
        seoScore: Math.round(result.seoScore),
        readabilityScore: Math.round(result.readabilityScore),
      });

      return saved;
    }),

  getGeneratedContent: protectedProcedure.query(async ({ ctx }) => {
    return db.getAIGeneratedContentByUser(ctx.user.id);
  }),

  getGeneratedContentById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getAIGeneratedContentById(input.id);
    }),

  deleteGeneratedContent: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteAIGeneratedContent(input.id);
      return { success: true };
    }),

  // ============ CONTENT BRIEF GENERATOR ============
  generateBrief: protectedProcedure
    .input(
      z.object({
        targetKeyword: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await seoService.generateContentBrief({
        targetKeyword: input.targetKeyword,
        userId: ctx.user.id,
      });

      const saved = await db.createContentBrief({
        userId: ctx.user.id,
        targetKeyword: result.keyword,
        title: `Content Brief: ${result.keyword}`,
        targetWordCount: result.recommendedWordCount,
        searchIntent: result.searchIntent,
        headings: JSON.stringify(result.recommendedHeadings),
        questionsToAnswer: JSON.stringify(result.questionsToAnswer),
        competitorWordCount: result.competitorAnalysis.avgWordCount,
        competitorHeadings: JSON.stringify(result.competitorAnalysis.commonHeadings),
        contentGaps: JSON.stringify(result.topicsCover),
        lsiKeywords: JSON.stringify(result.lsiKeywords),
        internalLinkSuggestions: JSON.stringify(result.internalLinkSuggestions),
        externalLinkSuggestions: JSON.stringify(result.externalLinkSuggestions),
      });

      return saved;
    }),

  getContentBriefs: protectedProcedure.query(async ({ ctx }) => {
    return db.getContentBriefsByUser(ctx.user.id);
  }),

  getContentBriefById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getContentBriefById(input.id);
    }),

  deleteContentBrief: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteContentBrief(input.id);
      return { success: true };
    }),
});
