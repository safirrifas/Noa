import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const analyticsRouter = router({
  exportReport: protectedProcedure
    .input(
      z.object({
        dateFrom: z.string().optional(),
        dateTo: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { generateAnalyticsReport } = await import("../reportGenerator");

      const dateFrom = input.dateFrom ? new Date(input.dateFrom) : undefined;
      const dateTo = input.dateTo ? new Date(input.dateTo) : undefined;

      const extractions = await db.getExtractionsByUserId(ctx.user.id);
      const generations = await db.getGenerationsByUserId(ctx.user.id);
      const sentiments = await db.getSentimentAnalysesByUserId(ctx.user.id);
      const projects = await db.getProjectsByUserId(ctx.user.id);

      const filteredExtractions =
        dateFrom && dateTo
          ? extractions.filter((e) => e.createdAt >= dateFrom && e.createdAt <= dateTo)
          : extractions;
      const filteredGenerations =
        dateFrom && dateTo
          ? generations.filter((g) => g.createdAt >= dateFrom && g.createdAt <= dateTo)
          : generations;
      const filteredSentiments =
        dateFrom && dateTo
          ? sentiments.filter((s) => s.createdAt >= dateFrom && s.createdAt <= dateTo)
          : sentiments;

      const extractionsByType = filteredExtractions.reduce(
        (acc: Record<string, number>, ext) => {
          const type = ext.sourceType || "unknown";
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {}
      );

      const generationsByType = filteredGenerations.reduce(
        (acc: Record<string, number>, gen) => {
          const type = gen.generationType || "unknown";
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {}
      );

      const sentimentDistribution = filteredSentiments.reduce(
        (acc: Record<string, number>, sent) => {
          const sentiment = sent.sentiment || "unknown";
          acc[sentiment] = (acc[sentiment] || 0) + 1;
          return acc;
        },
        {}
      );

      const getLast7Days = () => {
        const days = [];
        const endDate = dateTo ? new Date(dateTo) : new Date();
        for (let i = 6; i >= 0; i--) {
          const date = new Date(endDate);
          date.setDate(date.getDate() - i);
          days.push(date.toISOString().split("T")[0]);
        }
        return days;
      };

      const last7Days = getLast7Days();
      const activityData = last7Days.map((day) => {
        const extractionsCount = filteredExtractions.filter(
          (e) => e.createdAt.toISOString().split("T")[0] === day
        ).length;
        const generationsCount = filteredGenerations.filter(
          (g) => g.createdAt.toISOString().split("T")[0] === day
        ).length;

        return {
          date: new Date(day).toLocaleDateString("es-ES", { month: "short", day: "numeric" }),
          extracciones: extractionsCount,
          generaciones: generationsCount,
        };
      });

      const reportData = {
        projectsCount: projects.length,
        extractionsCount: filteredExtractions.length,
        generationsCount: filteredGenerations.length,
        sentimentsCount: filteredSentiments.length,
        extractionsByType,
        generationsByType,
        sentimentDistribution,
        activityData,
        dateRange:
          dateFrom && dateTo
            ? {
                from: dateFrom.toISOString(),
                to: dateTo.toISOString(),
              }
            : undefined,
      };

      const pdfBuffer = await generateAnalyticsReport(reportData);

      const { storagePut } = await import("../storage");
      const fileName = `reporte-analytics-${Date.now()}.pdf`;
      const { url } = await storagePut(
        `reports/${ctx.user.id}/${fileName}`,
        pdfBuffer,
        "application/pdf"
      );

      return { url, fileName };
    }),
});
