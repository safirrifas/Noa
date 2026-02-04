import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const favoritesRouter = router({
  add: protectedProcedure
    .input(
      z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.addFavorite({
        userId: ctx.user.id,
        itemType: input.itemType,
        itemId: input.itemId,
      });
    }),

  remove: protectedProcedure
    .input(
      z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await db.removeFavorite(ctx.user.id, input.itemType, input.itemId);
      return { success: true };
    }),

  list: protectedProcedure
    .input(
      z.object({
        itemType: z.enum(["project", "template", "automation"]).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getFavoritesByUserId(ctx.user.id, input.itemType);
    }),

  check: protectedProcedure
    .input(
      z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      })
    )
    .query(async ({ input, ctx }) => {
      const isFav = await db.isFavorite(ctx.user.id, input.itemType, input.itemId);
      return { isFavorite: isFav };
    }),
});
