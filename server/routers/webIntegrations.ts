import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const webIntegrationsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        platform: z.enum(["wordpress", "prestashop", "custom"]),
        name: z.string(),
        url: z.string().url(),
        credentials: z.record(z.string(), z.any()),
        config: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createWebIntegration({
        ...input,
        credentials: JSON.stringify(input.credentials),
        config: input.config ? JSON.stringify(input.config) : null,
        userId: ctx.user.id,
      });
    }),

  list: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getWebIntegrationsByUserId(ctx.user.id, input.projectId);
    }),

  test: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const integration = await db.getWebIntegrationById(input.id);
      if (!integration || integration.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const { WordPressClient, PrestaShopClient } = await import("../webIntegrations");
      const credentials = JSON.parse(integration.credentials || "{}");

      try {
        if (integration.platform === "wordpress") {
          const client = new WordPressClient(credentials);
          await client.getSiteInfo();
        } else if (integration.platform === "prestashop") {
          const client = new PrestaShopClient(credentials);
          await client.getProducts({ limit: 1 });
        }

        await db.updateWebIntegration(input.id, {
          status: "active",
          lastSync: new Date(),
        });

        return { success: true };
      } catch (error) {
        await db.updateWebIntegration(input.id, {
          status: "error",
        });
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Test failed",
        });
      }
    }),
});
