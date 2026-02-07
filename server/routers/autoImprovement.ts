import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const autoImprovementRouter = router({
  isCreator: protectedProcedure.query(({ ctx }) => {
    const ownerOpenId = process.env.OWNER_OPEN_ID;
    return {
      isCreator: ctx.user.openId === ownerOpenId,
      ownerOpenId,
      userOpenId: ctx.user.openId,
    };
  }),

  interpretCommand: protectedProcedure
    .input(
      z.object({
        command: z.string().min(10, "El comando debe tener al menos 10 caracteres"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const ownerOpenId = process.env.OWNER_OPEN_ID;
      if (ctx.user.openId !== ownerOpenId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede usar el sistema de auto-mejora",
        });
      }

      const autoImprovementService = await import("../services/autoImprovement");
      const plan = await autoImprovementService.interpretCommand(input.command);

      const validation = autoImprovementService.validatePlan(plan);
      if (!validation.valid) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Plan inválido: ${validation.errors.join(", ")}`,
        });
      }

      // Log de advertencias si existen
      if (validation.warnings && validation.warnings.length > 0) {
        console.log("[AutoImprovement] Advertencias:", validation.warnings.join("; "));
      }

      const improvement = await db.createSystemImprovement({
        creatorId: ctx.user.openId,
        command: input.command,
        interpretation: plan.interpretation,
        executionPlan: plan,
        status: "pending" as const,
        priority: plan.priority,
        category: plan.category,
        estimatedTime: plan.estimatedTime,
        filesAffected: plan.filesAffected,
        requiresApproval: plan.requiresApproval ? 1 : 0,
        success: 0,
      });

      if (improvement) {
        await db.createImprovementLog({
          improvementId: improvement.id,
          logType: "info",
          message: "Plan de mejora generado exitosamente",
          details: { filesCount: plan.filesAffected.length, stepsCount: plan.steps.length },
          step: "interpretation",
        });
      }

      return {
        improvement,
        plan,
        validation,
      };
    }),

  executePlan: protectedProcedure
    .input(
      z.object({
        improvementId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const ownerOpenId = process.env.OWNER_OPEN_ID;
      if (ctx.user.openId !== ownerOpenId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede ejecutar mejoras",
        });
      }

      const improvement = await db.getSystemImprovementById(input.improvementId);
      if (!improvement) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Mejora no encontrada" });
      }

      if (improvement.status !== "pending") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La mejora ya fue procesada",
        });
      }

      await db.updateSystemImprovement(input.improvementId, {
        status: "processing",
        startedAt: new Date(),
        approvedAt: new Date(),
      });

      await db.createImprovementLog({
        improvementId: input.improvementId,
        logType: "info",
        message: "Iniciando ejecución del plan",
        step: "execution",
      });

      try {
        const autoImprovementService = await import("../services/autoImprovement");
        const plan = improvement.executionPlan as any;

        const rollbackData = await autoImprovementService.generateRollbackData(plan.filesAffected);

        const result = await autoImprovementService.executePlan(plan);

        if (result.success) {
          await db.updateSystemImprovement(input.improvementId, {
            status: "completed",
            completedAt: new Date(),
            success: 1,
            changesApplied: result.filesModified,
            rollbackData,
          });

          await db.createImprovementLog({
            improvementId: input.improvementId,
            logType: "success",
            message: result.message,
            details: { filesModified: result.filesModified },
            step: "completion",
          });
        } else {
          throw new Error("Ejecución fallida");
        }

        return { success: true, result };
      } catch (error) {
        await db.updateSystemImprovement(input.improvementId, {
          status: "failed",
          completedAt: new Date(),
          success: 0,
          errorMessage: error instanceof Error ? error.message : "Error desconocido",
        });

        await db.createImprovementLog({
          improvementId: input.improvementId,
          logType: "error",
          message: `Error durante la ejecución: ${error instanceof Error ? error.message : "Error desconocido"}`,
          step: "execution",
        });

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Error al ejecutar mejora: ${error instanceof Error ? error.message : "Error desconocido"}`,
        });
      }
    }),

  listImprovements: protectedProcedure.query(async ({ ctx }) => {
    const ownerOpenId = process.env.OWNER_OPEN_ID;
    if (ctx.user.openId !== ownerOpenId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Solo el creador puede ver mejoras",
      });
    }

    return db.getSystemImprovementsByCreator(ctx.user.openId);
  }),

  getImprovement: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const ownerOpenId = process.env.OWNER_OPEN_ID;
      if (ctx.user.openId !== ownerOpenId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede ver mejoras",
        });
      }

      return db.getSystemImprovementById(input.id);
    }),

  getLogs: protectedProcedure
    .input(z.object({ improvementId: z.number() }))
    .query(async ({ input, ctx }) => {
      const ownerOpenId = process.env.OWNER_OPEN_ID;
      if (ctx.user.openId !== ownerOpenId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede ver logs",
        });
      }

      return db.getImprovementLogsByImprovementId(input.improvementId);
    }),

  rollback: protectedProcedure
    .input(z.object({ improvementId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const ownerOpenId = process.env.OWNER_OPEN_ID;
      if (ctx.user.openId !== ownerOpenId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede hacer rollback",
        });
      }

      const improvement = await db.getSystemImprovementById(input.improvementId);
      if (!improvement) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Mejora no encontrada" });
      }

      if (improvement.status !== "completed") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Solo se pueden revertir mejoras completadas",
        });
      }

      try {
        const autoImprovementService = await import("../services/autoImprovement");
        const rollbackData = improvement.rollbackData as Record<string, string>;

        await autoImprovementService.rollbackChanges(rollbackData);

        await db.updateSystemImprovement(input.improvementId, {
          status: "rolled_back",
        });

        await db.createImprovementLog({
          improvementId: input.improvementId,
          logType: "info",
          message: "Mejora revertida exitosamente",
          step: "rollback",
        });

        return { success: true, message: "Mejora revertida exitosamente" };
      } catch (error) {
        await db.createImprovementLog({
          improvementId: input.improvementId,
          logType: "error",
          message: `Error durante rollback: ${error instanceof Error ? error.message : "Error desconocido"}`,
          step: "rollback",
        });

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Error al revertir mejora: ${error instanceof Error ? error.message : "Error desconocido"}`,
        });
      }
    }),
});
