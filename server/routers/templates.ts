import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";
import { exportProject } from "../exporter";

export const templatesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getTemplatesByUserId(ctx.user.id);
  }),

  public: publicProcedure.query(async () => {
    return db.getPublicTemplates();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const template = await db.getTemplateById(input.id);
      if (!template) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plantilla no encontrada" });
      }
      if (
        template.userId !== ctx.user.id &&
        template.isPublic !== "yes" &&
        ctx.user.role !== "admin"
      ) {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }
      return template;
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        category: z.enum(["code", "config", "component", "api"]),
        templateContent: z.string().min(1),
        variables: z.array(z.string()).optional(),
        isPublic: z.enum(["yes", "no"]).default("no"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createTemplate({
        userId: ctx.user.id,
        name: input.name,
        description: input.description,
        category: input.category,
        templateContent: input.templateContent,
        variables: input.variables,
        isPublic: input.isPublic,
      });
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        templateContent: z.string().min(1).optional(),
        variables: z.array(z.string()).optional(),
        isPublic: z.enum(["yes", "no"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const template = await db.getTemplateById(input.id);
      if (!template) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plantilla no encontrada" });
      }
      if (template.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      const { id, ...updates } = input;
      await db.updateTemplate(id, updates);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.id);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      await db.deleteProject(input.id);
      return { success: true };
    }),

  export: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        format: z.enum(["json", "zip"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.id);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      const result = await exportProject(input.id, input.format);

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Error al exportar proyecto",
        });
      }

      const base64Data =
        result.data instanceof Buffer
          ? result.data.toString("base64")
          : Buffer.from(result.data || "").toString("base64");

      return {
        fileName: result.fileName,
        mimeType: result.mimeType,
        data: base64Data,
      };
    }),
});
