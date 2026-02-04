import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const searchRouter = router({
  global: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(100),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const searchTerm = `%${input.query.toLowerCase()}%`;
      const userId = ctx.user.id;

      const projects = await db.searchProjects(userId, searchTerm, input.limit);
      const templates = await db.searchTemplates(userId, searchTerm, input.limit);
      const automations = await db.searchAutomations(userId, searchTerm, input.limit);
      const seoAnalyses = await db.searchSeoAnalyses(userId, searchTerm, input.limit);

      return {
        projects,
        templates,
        automations,
        seoAnalyses,
        totalResults:
          projects.length + templates.length + automations.length + seoAnalyses.length,
      };
    }),
});
