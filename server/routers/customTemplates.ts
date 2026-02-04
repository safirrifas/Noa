import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const customTemplatesRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        category: z.enum(["code", "config", "document", "api"]),
        language: z.string().optional(),
        template: z.string(),
        variables: z
          .array(
            z.object({
              name: z.string(),
              type: z.string(),
              default: z.any().optional(),
              required: z.boolean(),
            })
          )
          .optional(),
        conditions: z.any().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createCustomTemplate({
        ...input,
        variables: input.variables ? JSON.stringify(input.variables) : null,
        conditions: input.conditions ? JSON.stringify(input.conditions) : null,
        isPublic: input.isPublic ? 1 : 0,
        userId: ctx.user.id,
      });
    }),

  list: protectedProcedure
    .input(
      z.object({
        category: z.enum(["code", "config", "document", "api"]).optional(),
        includePublic: z.boolean().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getCustomTemplatesByUserId(ctx.user.id, input.category, input.includePublic);
    }),

  render: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        variables: z.record(z.string(), z.any()),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const template = await db.getCustomTemplateById(input.id);
      if (!template) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      if (template.userId !== ctx.user.id && template.isPublic !== 1) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      let rendered = template.template;
      for (const [key, value] of Object.entries(input.variables)) {
        const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g");
        rendered = rendered.replace(regex, String(value));
      }

      await db.updateCustomTemplate(input.id, {
        usageCount: template.usageCount + 1,
      });

      return { rendered };
    }),
});
