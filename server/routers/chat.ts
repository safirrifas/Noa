import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { invokeLLM, type Message } from "../_core/llm";
import * as db from "../db";

export const chatRouter = router({
  history: protectedProcedure
    .input(
      z.object({
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      if (input.projectId) {
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }
        return db.getChatHistoryByProjectId(input.projectId, input.limit);
      }
      return db.getChatHistoryByUserId(ctx.user.id, input.limit);
    }),

  send: protectedProcedure
    .input(
      z.object({
        message: z.string().min(1),
        projectId: z.number().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await db.createChatMessage({
        userId: ctx.user.id,
        projectId: input.projectId,
        role: "user",
        content: input.message,
        metadata: input.metadata,
      });

      const history = input.projectId
        ? await db.getChatHistoryByProjectId(input.projectId, 10)
        : await db.getChatHistoryByUserId(ctx.user.id, 10);

      const messages: Message[] = [
        {
          role: "system",
          content:
            "Eres Noa, una IA asistente experta en extracción de datos, generación de código y configuraciones. Ayudas a los usuarios a gestionar sus proyectos de IA y automatización.",
        },
        ...history.reverse().map((h) => ({
          role: h.role as "user" | "assistant" | "system",
          content: h.content,
        })),
        { role: "user", content: input.message },
      ];

      try {
        const response = await invokeLLM({ messages });
        const messageContent =
          response.choices[0]?.message?.content || "Lo siento, no pude generar una respuesta.";
        const assistantMessage =
          typeof messageContent === "string" ? messageContent : JSON.stringify(messageContent);

        await db.createChatMessage({
          userId: ctx.user.id,
          projectId: input.projectId,
          role: "assistant",
          content: assistantMessage,
        });

        return { message: assistantMessage };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al procesar el mensaje",
        });
      }
    }),
});
