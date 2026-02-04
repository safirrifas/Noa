import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const exportRouter = router({
  projects: protectedProcedure
    .input(
      z.object({
        projectIds: z.array(z.number()).min(1).max(50),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { exportProjectsToZip } = await import("../services/bulkExport");

      const projects = await Promise.all(
        input.projectIds.map(async (id) => {
          const project = await db.getProjectById(id);
          if (!project || project.userId !== ctx.user.id) {
            return null;
          }
          return {
            id: project.id,
            name: project.name,
            data: project,
          };
        })
      );

      const validProjects = projects.filter(
        (p): p is NonNullable<typeof p> => p !== null
      );

      if (validProjects.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No se encontraron proyectos válidos",
        });
      }

      const zipBuffer = await exportProjectsToZip(validProjects);

      return {
        filename: `proyectos_${new Date().toISOString().split("T")[0]}.zip`,
        data: zipBuffer.toString("base64"),
        count: validProjects.length,
      };
    }),

  seoAnalyses: protectedProcedure
    .input(
      z.object({
        analysisIds: z.array(z.number()).min(1).max(50),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { exportSeoAnalysesToZip } = await import("../services/bulkExport");

      const analyses = await Promise.all(
        input.analysisIds.map(async (id) => {
          const analysis = await db.getSeoAnalysisById(id);
          if (!analysis || analysis.userId !== ctx.user.id) {
            return null;
          }
          return {
            id: analysis.id,
            name: analysis.keyword,
            data: analysis,
          };
        })
      );

      const validAnalyses = analyses.filter(
        (a): a is NonNullable<typeof a> => a !== null
      );

      if (validAnalyses.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No se encontraron análisis válidos",
        });
      }

      const zipBuffer = await exportSeoAnalysesToZip(validAnalyses);

      return {
        filename: `analisis_seo_${new Date().toISOString().split("T")[0]}.zip`,
        data: zipBuffer.toString("base64"),
        count: validAnalyses.length,
      };
    }),
});
