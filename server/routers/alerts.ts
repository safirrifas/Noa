import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const alertsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        isRead: z.enum(["yes", "no"]).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return db.listAlerts(ctx.user.id, input);
    }),

  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    return db.getUnreadAlertsCount(ctx.user.id);
  }),

  markAsRead: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.markAlertAsRead(input.id);
      return { success: true };
    }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    await db.markAllAlertsAsRead(ctx.user.id);
    return { success: true };
  }),

  resolve: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.resolveAlert(input.id);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(
      z.object({
        id: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      await db.deleteAlert(input.id);
      return { success: true };
    }),
});
