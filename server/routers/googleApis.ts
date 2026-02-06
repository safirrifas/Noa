/**
 * Google APIs Router - Endpoints para Google Ads, Search Console, Trends, Analytics
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const googleApisRouter = router({
  // ============ OAUTH ============
  getAuthUrl: protectedProcedure
    .input(
      z.object({
        services: z.array(z.enum(["ads", "searchConsole", "analytics"])),
        redirectUri: z.string().url(),
      })
    )
    .query(async ({ input }) => {
      const { GoogleAuthService, GOOGLE_SCOPES } = await import("../services/google/auth");

      const scopes: string[] = [];
      if (input.services.includes("ads")) scopes.push(...GOOGLE_SCOPES.ADS);
      if (input.services.includes("searchConsole")) scopes.push(...GOOGLE_SCOPES.SEARCH_CONSOLE);
      if (input.services.includes("analytics")) scopes.push(...GOOGLE_SCOPES.ANALYTICS);

      const auth = new GoogleAuthService({
        credentials: {
          clientId: process.env.GOOGLE_CLIENT_ID || "",
          clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
          redirectUri: input.redirectUri,
        },
        scopes,
      });

      return { authUrl: auth.getAuthUrl() };
    }),

  exchangeToken: protectedProcedure
    .input(
      z.object({
        code: z.string(),
        redirectUri: z.string().url(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { GoogleAuthService, GOOGLE_SCOPES } = await import("../services/google/auth");

      const auth = new GoogleAuthService({
        credentials: {
          clientId: process.env.GOOGLE_CLIENT_ID || "",
          clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
          redirectUri: input.redirectUri,
        },
        scopes: GOOGLE_SCOPES.ALL,
      });

      const tokens = await auth.exchangeCode(input.code);

      // Guardar tokens en BD
      await db.saveGoogleTokens({
        userId: ctx.user.id,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
        scope: tokens.scope,
      });

      return { success: true, expiresAt: tokens.expiresAt };
    }),

  // ============ GOOGLE ADS ============
  ads: router({
    getCampaigns: protectedProcedure
      .input(
        z.object({
          customerId: z.string(),
          includeMetrics: z.boolean().optional(),
          dateRange: z
            .object({
              start: z.string(),
              end: z.string(),
            })
            .optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAdsService } = await import("../services/google/ads");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "No hay tokens de Google configurados",
          });
        }

        const ads = new GoogleAdsService({
          developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
          customerId: input.customerId,
          accessToken: tokens.accessToken,
        });

        return ads.getCampaigns(input.includeMetrics, input.dateRange);
      }),

    getKeywords: protectedProcedure
      .input(
        z.object({
          customerId: z.string(),
          campaignId: z.string().optional(),
          adGroupId: z.string().optional(),
          includeMetrics: z.boolean().optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAdsService } = await import("../services/google/ads");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const ads = new GoogleAdsService({
          developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
          customerId: input.customerId,
          accessToken: tokens.accessToken,
        });

        return ads.getKeywords(input);
      }),

    getKeywordIdeas: protectedProcedure
      .input(
        z.object({
          customerId: z.string(),
          seedKeywords: z.array(z.string()).optional(),
          seedUrl: z.string().url().optional(),
          language: z.string().optional(),
          location: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { GoogleAdsService } = await import("../services/google/ads");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const ads = new GoogleAdsService({
          developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
          customerId: input.customerId,
          accessToken: tokens.accessToken,
        });

        return ads.getKeywordIdeas(input);
      }),

    getRecommendations: protectedProcedure
      .input(z.object({ customerId: z.string() }))
      .query(async ({ input, ctx }) => {
        const { GoogleAdsService } = await import("../services/google/ads");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const ads = new GoogleAdsService({
          developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
          customerId: input.customerId,
          accessToken: tokens.accessToken,
        });

        return ads.getRecommendations();
      }),

    getAccountPerformance: protectedProcedure
      .input(
        z.object({
          customerId: z.string(),
          dateRange: z.object({
            start: z.string(),
            end: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAdsService } = await import("../services/google/ads");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const ads = new GoogleAdsService({
          developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
          customerId: input.customerId,
          accessToken: tokens.accessToken,
        });

        return ads.getAccountPerformance(input.dateRange);
      }),
  }),

  // ============ SEARCH CONSOLE ============
  searchConsole: router({
    getSites: protectedProcedure.query(async ({ ctx }) => {
      const { SearchConsoleService } = await import("../services/google/searchConsole");
      const tokens = await db.getGoogleTokensByUser(ctx.user.id);

      if (!tokens) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
      }

      const sc = new SearchConsoleService({
        accessToken: tokens.accessToken,
        siteUrl: "", // No necesario para listar sitios
      });

      return sc.getSites();
    }),

    getOverview: protectedProcedure
      .input(
        z.object({
          siteUrl: z.string(),
          dateRange: z.object({
            start: z.string(),
            end: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { SearchConsoleService } = await import("../services/google/searchConsole");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const sc = new SearchConsoleService({
          accessToken: tokens.accessToken,
          siteUrl: input.siteUrl,
        });

        return sc.getSiteOverview(input.dateRange);
      }),

    getTopQueries: protectedProcedure
      .input(
        z.object({
          siteUrl: z.string(),
          startDate: z.string(),
          endDate: z.string(),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { SearchConsoleService } = await import("../services/google/searchConsole");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const sc = new SearchConsoleService({
          accessToken: tokens.accessToken,
          siteUrl: input.siteUrl,
        });

        return sc.getTopQueries(input.startDate, input.endDate, input.limit);
      }),

    getTopPages: protectedProcedure
      .input(
        z.object({
          siteUrl: z.string(),
          startDate: z.string(),
          endDate: z.string(),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { SearchConsoleService } = await import("../services/google/searchConsole");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const sc = new SearchConsoleService({
          accessToken: tokens.accessToken,
          siteUrl: input.siteUrl,
        });

        return sc.getTopPages(input.startDate, input.endDate, input.limit);
      }),

    inspectUrl: protectedProcedure
      .input(
        z.object({
          siteUrl: z.string(),
          url: z.string().url(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { SearchConsoleService } = await import("../services/google/searchConsole");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const sc = new SearchConsoleService({
          accessToken: tokens.accessToken,
          siteUrl: input.siteUrl,
        });

        return sc.inspectUrl(input.url);
      }),

    findOpportunities: protectedProcedure
      .input(
        z.object({
          siteUrl: z.string(),
          dateRange: z.object({
            start: z.string(),
            end: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { SearchConsoleService } = await import("../services/google/searchConsole");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const sc = new SearchConsoleService({
          accessToken: tokens.accessToken,
          siteUrl: input.siteUrl,
        });

        return sc.findOpportunities(input.dateRange);
      }),
  }),

  // ============ GOOGLE TRENDS ============
  trends: router({
    analyze: protectedProcedure
      .input(
        z.object({
          keyword: z.string(),
          geo: z.string().optional(),
          months: z.number().min(1).max(60).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { GoogleTrendsService } = await import("../services/google/trends");
        const trends = new GoogleTrendsService();
        return trends.analyzeKeyword(input.keyword, {
          geo: input.geo,
          months: input.months,
        });
      }),

    compare: protectedProcedure
      .input(
        z.object({
          keywords: z.array(z.string()).min(2).max(5),
          geo: z.string().optional(),
          startTime: z.date().optional(),
          endTime: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { GoogleTrendsService } = await import("../services/google/trends");
        const trends = new GoogleTrendsService();
        return trends.compareKeywords(input.keywords, {
          geo: input.geo,
          startTime: input.startTime,
          endTime: input.endTime,
        });
      }),

    getRelatedQueries: protectedProcedure
      .input(
        z.object({
          keyword: z.string(),
          geo: z.string().optional(),
        })
      )
      .query(async ({ input }) => {
        const { GoogleTrendsService } = await import("../services/google/trends");
        const trends = new GoogleTrendsService();
        return trends.getRelatedQueries(input.keyword, { geo: input.geo });
      }),

    getDailyTrends: protectedProcedure
      .input(z.object({ geo: z.string().optional() }))
      .query(async ({ input }) => {
        const { GoogleTrendsService } = await import("../services/google/trends");
        const trends = new GoogleTrendsService();
        return trends.getDailyTrends(input.geo || "US");
      }),

    getRegionalInterest: protectedProcedure
      .input(
        z.object({
          keyword: z.string(),
          geo: z.string().optional(),
          resolution: z.enum(["COUNTRY", "REGION", "CITY", "DMA"]).optional(),
        })
      )
      .query(async ({ input }) => {
        const { GoogleTrendsService } = await import("../services/google/trends");
        const trends = new GoogleTrendsService();
        return trends.getInterestByRegion(input.keyword, {
          geo: input.geo,
          resolution: input.resolution,
        });
      }),
  }),

  // ============ GOOGLE ANALYTICS ============
  analytics: router({
    getDashboard: protectedProcedure
      .input(
        z.object({
          propertyId: z.string(),
          dateRange: z.object({
            startDate: z.string(),
            endDate: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAnalyticsService } = await import("../services/google/analytics");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const analytics = new GoogleAnalyticsService({
          accessToken: tokens.accessToken,
          propertyId: input.propertyId,
        });

        return analytics.getSiteDashboard(input.dateRange);
      }),

    getTrafficSources: protectedProcedure
      .input(
        z.object({
          propertyId: z.string(),
          dateRange: z.object({
            startDate: z.string(),
            endDate: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAnalyticsService } = await import("../services/google/analytics");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const analytics = new GoogleAnalyticsService({
          accessToken: tokens.accessToken,
          propertyId: input.propertyId,
        });

        return analytics.getTrafficSources(input.dateRange);
      }),

    getTopPages: protectedProcedure
      .input(
        z.object({
          propertyId: z.string(),
          dateRange: z.object({
            startDate: z.string(),
            endDate: z.string(),
          }),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAnalyticsService } = await import("../services/google/analytics");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const analytics = new GoogleAnalyticsService({
          accessToken: tokens.accessToken,
          propertyId: input.propertyId,
        });

        return analytics.getTopPages(input.dateRange, input.limit);
      }),

    getUserDemographics: protectedProcedure
      .input(
        z.object({
          propertyId: z.string(),
          dateRange: z.object({
            startDate: z.string(),
            endDate: z.string(),
          }),
        })
      )
      .query(async ({ input, ctx }) => {
        const { GoogleAnalyticsService } = await import("../services/google/analytics");
        const tokens = await db.getGoogleTokensByUser(ctx.user.id);

        if (!tokens) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "No autenticado con Google" });
        }

        const analytics = new GoogleAnalyticsService({
          accessToken: tokens.accessToken,
          propertyId: input.propertyId,
        });

        return analytics.getUserDemographics(input.dateRange);
      }),
  }),
});
