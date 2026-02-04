import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const voiceRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getVoiceRecognitionsByUserId(ctx.user.id);
  }),

  byProject: protectedProcedure
    .input(z.object({ projectId: z.number() }))
    .query(async ({ input }) => {
      return db.getVoiceRecognitionsByProjectId(input.projectId);
    }),

  transcribe: protectedProcedure
    .input(
      z.object({
        audioUrl: z.string().url(),
        fileName: z.string().optional(),
        projectId: z.number().optional(),
        language: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const recognition = await db.createVoiceRecognition({
        userId: ctx.user.id,
        projectId: input.projectId,
        audioUrl: input.audioUrl,
        audioKey: input.audioUrl.split("/").pop() || "",
        fileName: input.fileName,
        status: "processing",
      });

      try {
        const { transcribeAudio } = await import("../_core/voiceTranscription");
        const result = await transcribeAudio({
          audioUrl: input.audioUrl,
          language: input.language,
        });

        if ("error" in result) {
          throw new Error(result.error);
        }

        await db.updateVoiceRecognition(recognition.id, {
          transcription: result.text,
          language: result.language,
          status: "completed",
          completedAt: new Date(),
          metadata: { segments: result.segments },
        });

        return {
          id: recognition.id,
          transcription: result.text,
          language: result.language,
        };
      } catch (error) {
        await db.updateVoiceRecognition(recognition.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        });
        throw error;
      }
    }),
});
