import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const diagnosticsRouter = router({
  run: protectedProcedure
    .input(
      z.object({
        diagnosticType: z.enum(["system", "web", "app", "hardware"]),
        target: z.string().optional(),
        projectId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { diagnoseWebsite, diagnoseSystem, diagnoseApp, diagnoseHardware } = await import(
        "../diagnostics"
      );

      const diagnostic = await db.createDiagnostic({
        userId: ctx.user.id,
        projectId: input.projectId || null,
        diagnosticType: input.diagnosticType,
        target: input.target || input.diagnosticType,
        status: "running",
      });

      try {
        let result;
        switch (input.diagnosticType) {
          case "web":
            if (!input.target) throw new Error("Target URL required for web diagnosis");
            result = await diagnoseWebsite(input.target);
            break;
          case "system":
            result = await diagnoseSystem();
            break;
          case "app":
            if (!input.target) throw new Error("Target URL required for app diagnosis");
            result = await diagnoseApp(input.target);
            break;
          case "hardware":
            result = await diagnoseHardware();
            break;
          default:
            throw new Error("Invalid diagnostic type");
        }

        await db.updateDiagnostic(diagnostic.id, {
          status: result.success ? "completed" : "failed",
          results: result.success ? JSON.stringify({ success: result.success }) : null,
          metrics: result.metrics ? JSON.stringify(result.metrics) : null,
          issues: result.issues ? JSON.stringify(result.issues) : null,
          recommendations: result.recommendations ? JSON.stringify(result.recommendations) : null,
          score: result.score || null,
          error: result.error || null,
          completedAt: new Date(),
        });

        return {
          id: diagnostic.id,
          ...result,
        };
      } catch (error) {
        await db.updateDiagnostic(diagnostic.id, {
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
        diagnosticType: z.enum(["system", "web", "app", "hardware"]).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getDiagnosticsByUserId(ctx.user.id, input.diagnosticType);
    }),

  get: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.getDiagnosticById(input.id);
    }),
});
