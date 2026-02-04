import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const sentimentRouter = router({
  analyze: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        sourceType: z.enum(["extraction", "transcription", "text"]),
        sourceId: z.number().optional(),
        content: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { analyzeSentiment } = await import("../sentiment");
      const result = await analyzeSentiment(input.content);

      const analysis = await db.createSentimentAnalysis({
        projectId: input.projectId,
        sourceType: input.sourceType,
        sourceId: input.sourceId || null,
        content: input.content,
        sentiment: result.sentiment,
        confidence: result.confidence,
        emotions: JSON.stringify(result.emotions),
        keywords: JSON.stringify(result.keywords),
        userId: ctx.user.id,
      });

      return {
        ...analysis,
        emotions: result.emotions,
        keywords: result.keywords,
        summary: result.summary,
      };
    }),

  list: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getSentimentAnalysesByUserId(ctx.user.id, input.projectId);
    }),
});
