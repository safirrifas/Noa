import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const activityRouter = router({
  register: protectedProcedure
    .input(
      z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template", "automation"]),
        resourceId: z.number(),
        action: z.enum(["access", "create", "edit", "delete", "share", "comment", "favorite"]),
        metadata: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return db.createActivityLog({
        userId: ctx.user.id,
        resourceType: input.resourceType as
          | "project"
          | "diagnostic"
          | "seo"
          | "template"
          | "automation",
        resourceId: input.resourceId,
        action: input.action as
          | "access"
          | "create"
          | "edit"
          | "delete"
          | "share"
          | "comment"
          | "favorite",
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      });
    }),

  getByResource: protectedProcedure
    .input(
      z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template", "automation"]),
        resourceId: z.number(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const logs = await db.getActivityLogsByResource(
        input.resourceType,
        input.resourceId,
        input.limit
      );
      return logs;
    }),

  getByUser: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const logs = await db.getActivityLogsByUser(ctx.user.id, input.limit);
      return logs;
    }),

  getRecent: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const logs = await db.getRecentActivity(input.limit);
      return logs;
    }),

  getByAction: protectedProcedure
    .input(
      z.object({
        action: z.enum(["access", "create", "edit", "delete", "share", "comment", "favorite"]),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const logs = await db.getActivityLogsByAction(input.action, input.limit);
      return logs;
    }),
});
