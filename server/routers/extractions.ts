import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";
import { extractContent } from "../extractors";

export const extractionsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getExtractionsByUserId(ctx.user.id);
  }),

  byProject: protectedProcedure
    .input(z.object({ projectId: z.number() }))
    .query(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.projectId);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      return db.getExtractionsByProjectId(input.projectId);
    }),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        sourceType: z.enum(["pdf", "word", "txt", "web", "database", "json", "yaml", "xml"]),
        sourceUrl: z.string().optional(),
        sourceFileName: z.string().optional(),
        extractedContent: z.string().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.projectId);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      return db.createExtraction({
        projectId: input.projectId,
        userId: ctx.user.id,
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl,
        sourceFileName: input.sourceFileName,
        extractedContent: input.extractedContent,
        metadata: input.metadata,
        status: "pending",
      });
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "processing", "completed", "failed"]),
        extractedContent: z.string().optional(),
        errorMessage: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      await db.updateExtraction(id, {
        ...updates,
        completedAt:
          input.status === "completed" || input.status === "failed" ? new Date() : undefined,
      });
      return { success: true };
    }),

  extract: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        sourceType: z.enum(["pdf", "word", "txt", "web", "json", "yaml", "xml", "config"]),
        sourceUrl: z.string().optional(),
        sourceContent: z.string().optional(),
        fileName: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const extraction = await db.createExtraction({
        projectId: input.projectId,
        userId: ctx.user.id,
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl,
        sourceFileName: input.fileName,
        status: "processing",
      });

      try {
        let extractedData = "";
        let extractionMetadata: Record<string, unknown> = {};

        if (input.sourceType === "web" && input.sourceUrl) {
          const result = await extractContent("", "web", { url: input.sourceUrl });
          if (result.success) {
            extractedData = result.text;
            extractionMetadata = result.metadata || {};
          } else {
            throw new Error(result.error || "Error en extracción web");
          }
        } else if (input.sourceContent) {
          const result = await extractContent(input.sourceContent, input.sourceType as any);
          if (result.success) {
            extractedData = result.text;
            extractionMetadata = result.metadata || {};
          } else {
            throw new Error(result.error || "Error en extracción");
          }
        } else {
          throw new Error("Se requiere sourceUrl o sourceContent");
        }

        await db.updateExtraction(extraction.id, {
          extractedContent: extractedData,
          status: "completed",
          completedAt: new Date(),
          metadata: extractionMetadata,
        });

        return {
          id: extraction.id,
          extractedContent: extractedData,
          metadata: extractionMetadata,
        };
      } catch (error) {
        await db.updateExtraction(extraction.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Error desconocido",
          completedAt: new Date(),
        });
        throw error;
      }
    }),
});
