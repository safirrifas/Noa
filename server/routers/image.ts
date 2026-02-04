import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { invokeLLM } from "../_core/llm";
import * as db from "../db";

export const imageRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getImageRecognitionsByUserId(ctx.user.id);
  }),

  byProject: protectedProcedure
    .input(z.object({ projectId: z.number() }))
    .query(async ({ input }) => {
      return db.getImageRecognitionsByProjectId(input.projectId);
    }),

  analyze: protectedProcedure
    .input(
      z.object({
        imageUrl: z.string().url(),
        fileName: z.string().optional(),
        projectId: z.number().optional(),
        extractText: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const recognition = await db.createImageRecognition({
        userId: ctx.user.id,
        projectId: input.projectId,
        imageUrl: input.imageUrl,
        imageKey: input.imageUrl.split("/").pop() || "",
        fileName: input.fileName,
        status: "processing",
      });

      try {
        const prompt = input.extractText
          ? "Describe esta imagen en detalle y extrae todo el texto visible."
          : "Describe esta imagen en detalle.";

        const response = await invokeLLM({
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: input.imageUrl } },
              ],
            },
          ],
        });

        const content = response.choices[0]?.message?.content;
        const description = typeof content === "string" ? content : "";

        let extractedText = "";
        if (input.extractText && description) {
          const textMatch = description.match(/texto[:\s]+([^\n]+)/i);
          extractedText = textMatch ? textMatch[1] : "";
        }

        await db.updateImageRecognition(recognition.id, {
          description,
          extractedText: extractedText || null,
          status: "completed",
          completedAt: new Date(),
        });

        return {
          id: recognition.id,
          description,
          extractedText,
        };
      } catch (error) {
        await db.updateImageRecognition(recognition.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        });
        throw error;
      }
    }),
});
