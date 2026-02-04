import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const webAutomationRouter = router({
  execute: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        integrationId: z.number().optional(),
        name: z.string(),
        url: z.string().url(),
        actions: z.array(
          z.object({
            type: z.enum([
              "navigate",
              "click",
              "type",
              "select",
              "wait",
              "screenshot",
              "extract",
            ]),
            selector: z.string().optional(),
            value: z.string().optional(),
            timeout: z.number().optional(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const automation = await db.createWebAutomation({
        projectId: input.projectId,
        integrationId: input.integrationId || null,
        name: input.name,
        url: input.url,
        actions: JSON.stringify(input.actions),
        userId: ctx.user.id,
      });

      const { runWebAutomation } = await import("../webAutomation");
      try {
        await db.updateWebAutomation(automation.id, { status: "running" });
        const result = await runWebAutomation(input.url, input.actions);

        await db.updateWebAutomation(automation.id, {
          status: result.success ? "completed" : "failed",
          result: JSON.stringify(result.data),
          error: result.error || null,
          completedAt: new Date(),
        });

        return {
          id: automation.id,
          ...result,
        };
      } catch (error) {
        await db.updateWebAutomation(automation.id, {
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        });
        throw error;
      }
    }),

  list: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getWebAutomationsByUserId(ctx.user.id, input.projectId);
    }),
});
