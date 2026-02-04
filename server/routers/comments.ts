import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const commentsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
        content: z.string().min(1),
        parentId: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return db.createComment({
        userId: ctx.user.id,
        ...input,
      });
    }),

  list: protectedProcedure
    .input(
      z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
      })
    )
    .query(async ({ input }) => {
      return db.listComments(input.resourceType, input.resourceId);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      await db.updateComment(input.id, input.content);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.deleteComment(input.id);
      return { success: true };
    }),
});
