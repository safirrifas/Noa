import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const sharesRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        sharedWithId: z.number(),
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
        permission: z.enum(["view", "edit"]).default("view"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return db.createShare({
        ownerId: ctx.user.id,
        ...input,
      });
    }),

  list: protectedProcedure
    .input(
      z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]).optional(),
        asOwner: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return db.listShares(ctx.user.id, input);
    }),

  delete: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.deleteShare(input.id);
      return { success: true };
    }),
});
