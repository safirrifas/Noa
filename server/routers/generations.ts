import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { invokeLLM, type Message } from "../_core/llm";
import * as db from "../db";
import * as generators from "../generators";

export const generationsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.getGenerationsByUserId(ctx.user.id);
  }),

  byProject: protectedProcedure
    .input(z.object({ projectId: z.number() }))
    .query(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.projectId);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      return db.getGenerationsByProjectId(input.projectId);
    }),

  generate: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        generationType: z.enum([
          "code_python",
          "code_javascript",
          "code_typescript",
          "component_react",
          "component_vue",
          "api_rest",
          "config_env",
          "config_react",
          "config_vue",
          "config_server",
        ]),
        prompt: z.string().min(1),
        language: z.string().optional(),
        templateId: z.number().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.projectId);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      const generation = await db.createGeneration({
        projectId: input.projectId,
        userId: ctx.user.id,
        generationType: input.generationType,
        prompt: input.prompt,
        language: input.language,
        templateId: input.templateId,
        metadata: input.metadata,
        status: "processing",
      });

      try {
        let templateContent = "";
        if (input.templateId) {
          const template = await db.getTemplateById(input.templateId);
          if (template) {
            templateContent = template.templateContent;
            await db.incrementTemplateUsage(input.templateId);
          }
        }

        let systemPrompt = "Eres un asistente experto en programación y generación de código.";

        if (input.generationType.startsWith("code_")) {
          systemPrompt += ` Genera código limpio, bien documentado y siguiendo las mejores prácticas de ${input.language || input.generationType.replace("code_", "")}.`;
        } else if (input.generationType.startsWith("component_")) {
          systemPrompt += ` Genera componentes reutilizables y bien estructurados para ${input.generationType.replace("component_", "")}.`;
        } else if (input.generationType.startsWith("config_")) {
          systemPrompt += ` Genera archivos de configuración válidos y completos.`;
        } else if (input.generationType === "api_rest") {
          systemPrompt += ` Genera APIs REST completas con endpoints, validación y manejo de errores.`;
        }

        if (templateContent) {
          systemPrompt += `\n\nUsa esta plantilla como base:\n${templateContent}`;
        }

        const response = await invokeLLM({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: input.prompt },
          ] as Message[],
        });

        const messageContent = response.choices[0]?.message?.content || "";
        const generatedContent =
          typeof messageContent === "string" ? messageContent : JSON.stringify(messageContent);

        await db.updateGeneration(generation.id, {
          generatedContent,
          status: "completed",
          completedAt: new Date(),
        });

        return { ...generation, generatedContent, status: "completed" as const };
      } catch (error) {
        await db.updateGeneration(generation.id, {
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Error desconocido",
          completedAt: new Date(),
        });

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al generar contenido",
        });
      }
    }),

  quickGenerate: protectedProcedure
    .input(
      z.object({
        projectId: z.number(),
        type: z.enum([
          "env",
          "react-config",
          "vue-config",
          "server-config",
          "python-code",
          "js-code",
          "rest-api",
        ]),
        name: z.string(),
        options: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const project = await db.getProjectById(input.projectId);
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
      }
      if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
      }

      let result: generators.GeneratorResult;
      const options = input.options || {};

      switch (input.type) {
        case "env":
          result = generators.generateEnvFile(options as Record<string, string>);
          break;
        case "react-config":
          result = generators.generateReactConfig(options as any);
          break;
        case "vue-config":
          result = generators.generateVueConfig(options as any);
          break;
        case "server-config":
          result = generators.generateServerConfig(options as any);
          break;
        case "python-code":
          result = generators.generatePythonCode({
            type: (options.codeType as any) || "script",
            name: input.name,
            description: options.description as string,
          });
          break;
        case "js-code":
          result = generators.generateJavaScriptCode({
            type: (options.codeType as any) || "function",
            name: input.name,
            typescript: options.typescript as boolean,
            framework: (options.framework as any) || "none",
          });
          break;
        case "rest-api":
          result = generators.generateRESTAPI({
            name: input.name,
            endpoints: (options.endpoints as any) || [],
            typescript: options.typescript as boolean,
          });
          break;
        default:
          throw new Error("Tipo de generación no soportado");
      }

      if (!result.success) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error });
      }

      const typeMap: Record<string, string> = {
        env: "config_env",
        "react-config": "config_react",
        "vue-config": "config_vue",
        "server-config": "config_server",
        "python-code": "code_python",
        "js-code": "code_javascript",
        "rest-api": "api_rest",
      };

      const generation = await db.createGeneration({
        projectId: input.projectId,
        userId: ctx.user.id,
        generationType: typeMap[input.type] as any,
        prompt: `Quick generate: ${input.type} - ${input.name}`,
        language: result.language,
        generatedContent: result.content,
        status: "completed",
        completedAt: new Date(),
      });

      return {
        ...generation,
        fileName: result.fileName,
      };
    }),
});
