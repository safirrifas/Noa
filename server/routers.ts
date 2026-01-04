import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM, type Message } from "./_core/llm";
import { TRPCError } from "@trpc/server";
import { extractContent } from "./extractors";
import * as generators from "./generators";
import { exportProject } from "./exporter";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ PROJECT ROUTER ============
  projects: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getProjectsByUserId(ctx.user.id);
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.id);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para ver este proyecto" });
        }
        return project;
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        type: z.enum(["extraction", "generation", "mixed"]),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.createProject({
          userId: ctx.user.id,
          name: input.name,
          description: input.description,
          type: input.type,
          metadata: input.metadata,
        });
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        status: z.enum(["active", "completed", "archived"]).optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.id);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para editar este proyecto" });
        }

        const { id, ...updates } = input;
        await db.updateProject(id, updates);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.id);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para eliminar este proyecto" });
        }

        await db.deleteProject(input.id);
        return { success: true };
      }),

    versions: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para ver este proyecto" });
        }

        return db.getProjectVersions(input.projectId);
      }),

    createVersion: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        versionNumber: z.number(),
        changes: z.string().optional(),
        snapshot: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para crear versiones" });
        }

        return db.createProjectVersion({
          projectId: input.projectId,
          versionNumber: input.versionNumber,
          changes: input.changes,
          snapshot: input.snapshot,
          createdBy: ctx.user.id,
        });
      }),
  }),

  // ============ EXTRACTION ROUTER ============
  extractions: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getExtractionsByUserId(ctx.user.id);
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

        return db.getExtractionsByProjectId(input.projectId);
      }),

    create: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        sourceType: z.enum(["pdf", "word", "txt", "web", "database", "json", "yaml", "xml"]),
        sourceUrl: z.string().optional(),
        sourceFileName: z.string().optional(),
        extractedContent: z.string().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }

        return db.createExtraction({
          projectId: input.projectId,
          userId: ctx.user.id,
          sourceType: input.sourceType,
          sourceUrl: input.sourceUrl,
          sourceFileName: input.sourceFileName,
          extractedContent: input.extractedContent,
          metadata: input.metadata,
          status: "pending",
        });
      }),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "processing", "completed", "failed"]),
        extractedContent: z.string().optional(),
        errorMessage: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateExtraction(id, {
          ...updates,
          completedAt: input.status === "completed" || input.status === "failed" ? new Date() : undefined,
        });
        return { success: true };
      }),

    extract: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        sourceType: z.enum(["pdf", "word", "txt", "web", "json", "yaml", "xml", "config"]),
        sourceUrl: z.string().optional(),
        sourceContent: z.string().optional(),
        fileName: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create extraction record
        const extraction = await db.createExtraction({
          projectId: input.projectId,
          userId: ctx.user.id,
          sourceType: input.sourceType,
          sourceUrl: input.sourceUrl,
          sourceFileName: input.fileName,
          status: "processing",
        });

        try {
          // Perform extraction
          let extractedData = "";
          let extractionMetadata: Record<string, unknown> = {};

          if (input.sourceType === "web" && input.sourceUrl) {
            const result = await extractContent("", "web", { url: input.sourceUrl });
            if (result.success) {
              extractedData = result.text;
              extractionMetadata = result.metadata || {};
            } else {
              throw new Error(result.error || "Error en extracción web");
            }
          } else if (input.sourceContent) {
            const result = await extractContent(input.sourceContent, input.sourceType as any);
            if (result.success) {
              extractedData = result.text;
              extractionMetadata = result.metadata || {};
            } else {
              throw new Error(result.error || "Error en extracción");
            }
          } else {
            throw new Error("Se requiere sourceUrl o sourceContent");
          }

          // Update with results
          await db.updateExtraction(extraction.id, {
            extractedContent: extractedData,
            status: "completed",
            completedAt: new Date(),
            metadata: extractionMetadata,
          });

          return {
            id: extraction.id,
            extractedContent: extractedData,
            metadata: extractionMetadata,
          };
        } catch (error) {
          await db.updateExtraction(extraction.id, {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Error desconocido",
            completedAt: new Date(),
          });
          throw error;
        }
      }),
  }),

  // ============ GENERATION ROUTER ============
  generations: router({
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
      .input(z.object({
        projectId: z.number(),
        generationType: z.enum([
          "code_python", "code_javascript", "code_typescript",
          "component_react", "component_vue", "api_rest",
          "config_env", "config_react", "config_vue", "config_server"
        ]),
        prompt: z.string().min(1),
        language: z.string().optional(),
        templateId: z.number().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }

        // Create generation record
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
          // Get template if specified
          let templateContent = "";
          if (input.templateId) {
            const template = await db.getTemplateById(input.templateId);
            if (template) {
              templateContent = template.templateContent;
              await db.incrementTemplateUsage(input.templateId);
            }
          }

          // Build system prompt based on generation type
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

          // Call OpenAI API
          const response = await invokeLLM({
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: input.prompt }
            ] as Message[],
          });

          const messageContent = response.choices[0]?.message?.content || "";
          const generatedContent = typeof messageContent === "string" ? messageContent : JSON.stringify(messageContent);

          // Update generation with result
          await db.updateGeneration(generation.id, {
            generatedContent,
            status: "completed",
            completedAt: new Date(),
          });

          return { ...generation, generatedContent, status: "completed" as const };
        } catch (error) {
          // Update generation with error
          await db.updateGeneration(generation.id, {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Error desconocido",
            completedAt: new Date(),
          });

          throw new TRPCError({ 
            code: "INTERNAL_SERVER_ERROR", 
            message: "Error al generar contenido" 
          });
        }
      }),

    quickGenerate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["env", "react-config", "vue-config", "server-config", "python-code", "js-code", "rest-api"]),
        name: z.string(),
        options: z.record(z.string(), z.unknown()).optional(),
      }))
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

        // Map type to database enum
        const typeMap: Record<string, string> = {
          "env": "config_env",
          "react-config": "config_react",
          "vue-config": "config_vue",
          "server-config": "config_server",
          "python-code": "code_python",
          "js-code": "code_javascript",
          "rest-api": "api_rest",
        };

        // Save to database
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
  }),

  // ============ TEMPLATE ROUTER ============
  templates: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getTemplatesByUserId(ctx.user.id);
    }),

    public: publicProcedure.query(async () => {
      return db.getPublicTemplates();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const template = await db.getTemplateById(input.id);
        if (!template) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Plantilla no encontrada" });
        }
        if (template.userId !== ctx.user.id && template.isPublic !== "yes" && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }
        return template;
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        category: z.enum(["code", "config", "component", "api"]),
        templateContent: z.string().min(1),
        variables: z.array(z.string()).optional(),
        isPublic: z.enum(["yes", "no"]).default("no"),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.createTemplate({
          userId: ctx.user.id,
          name: input.name,
          description: input.description,
          category: input.category,
          templateContent: input.templateContent,
          variables: input.variables,
          isPublic: input.isPublic,
        });
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        templateContent: z.string().min(1).optional(),
        variables: z.array(z.string()).optional(),
        isPublic: z.enum(["yes", "no"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const template = await db.getTemplateById(input.id);
        if (!template) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Plantilla no encontrada" });
        }
        if (template.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }

        const { id, ...updates } = input;
        await db.updateTemplate(id, updates);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.id);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }

        await db.deleteProject(input.id);
        return { success: true };
      }),

    export: protectedProcedure
      .input(z.object({
        id: z.number(),
        format: z.enum(["json", "zip"]),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.id);
        if (!project) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
        }
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso" });
        }

        const result = await exportProject(input.id, input.format);
        
        if (!result.success) {
          throw new TRPCError({ 
            code: "INTERNAL_SERVER_ERROR", 
            message: result.error || "Error al exportar proyecto" 
          });
        }

        // Convert data to base64 for transmission
        const base64Data = result.data instanceof Buffer 
          ? result.data.toString("base64")
          : Buffer.from(result.data || "").toString("base64");

        return {
          fileName: result.fileName,
          mimeType: result.mimeType,
          data: base64Data,
        };
      }),
  }),

  // ============ CHAT ROUTER ============
  chat: router({
    history: protectedProcedure
      .input(z.object({ 
        projectId: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      }))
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
      .input(z.object({
        message: z.string().min(1),
        projectId: z.number().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Save user message
        await db.createChatMessage({
          userId: ctx.user.id,
          projectId: input.projectId,
          role: "user",
          content: input.message,
          metadata: input.metadata,
        });

        // Get recent chat history for context
        const history = input.projectId
          ? await db.getChatHistoryByProjectId(input.projectId, 10)
          : await db.getChatHistoryByUserId(ctx.user.id, 10);

        // Build messages for LLM
        const messages: Message[] = [
          {
            role: "system",
            content: "Eres Noa, una IA asistente experta en extracción de datos, generación de código y configuraciones. Ayudas a los usuarios a gestionar sus proyectos de IA y automatización."
          },
          ...history.reverse().map(h => ({
            role: h.role as "user" | "assistant" | "system",
            content: h.content
          })),
          { role: "user", content: input.message }
        ];

        try {
          // Call OpenAI API
          const response = await invokeLLM({ messages });
          const messageContent = response.choices[0]?.message?.content || "Lo siento, no pude generar una respuesta.";
          const assistantMessage = typeof messageContent === "string" ? messageContent : JSON.stringify(messageContent);

          // Save assistant message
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
            message: "Error al procesar el mensaje"
          });
        }
      }),
  }),

  // ============ VOICE RECOGNITION ROUTER ============
  voice: router({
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
        // Create initial record
        const recognition = await db.createVoiceRecognition({
          userId: ctx.user.id,
          projectId: input.projectId,
          audioUrl: input.audioUrl,
          audioKey: input.audioUrl.split("/").pop() || "",
          fileName: input.fileName,
          status: "processing",
        });

        try {
          // Call Whisper API via transcribeAudio helper
          const { transcribeAudio } = await import("./_core/voiceTranscription");
          const result = await transcribeAudio({
            audioUrl: input.audioUrl,
            language: input.language,
          });

          // Check if it's an error
          if ('error' in result) {
            throw new Error(result.error);
          }

          // Update with transcription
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
  }),

  // ============ IMAGE RECOGNITION ROUTER ============
  image: router({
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
        // Create initial record
        const recognition = await db.createImageRecognition({
          userId: ctx.user.id,
          projectId: input.projectId,
          imageUrl: input.imageUrl,
          imageKey: input.imageUrl.split("/").pop() || "",
          fileName: input.fileName,
          status: "processing",
        });

        try {
          // Call OpenAI Vision API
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

          // Extract text if requested
          let extractedText = "";
          if (input.extractText && description) {
            const textMatch = description.match(/texto[:\s]+([^\n]+)/i);
            extractedText = textMatch ? textMatch[1] : "";
          }

          // Update with results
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
  }),

  // ============ SENTIMENT ANALYSIS ROUTER ============
  analytics: router({
    exportReport: protectedProcedure
      .input(z.object({
        dateFrom: z.string().optional(),
        dateTo: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { generateAnalyticsReport } = await import("./reportGenerator");
        
        // Obtener datos filtrados por fecha
        const dateFrom = input.dateFrom ? new Date(input.dateFrom) : undefined;
        const dateTo = input.dateTo ? new Date(input.dateTo) : undefined;
        
        const extractions = await db.getExtractionsByUserId(ctx.user.id);
        const generations = await db.getGenerationsByUserId(ctx.user.id);
        const sentiments = await db.getSentimentAnalysesByUserId(ctx.user.id);
        const projects = await db.getProjectsByUserId(ctx.user.id);
        
        // Filtrar por fecha si se especifica
        const filteredExtractions = dateFrom && dateTo
          ? extractions.filter(e => e.createdAt >= dateFrom && e.createdAt <= dateTo)
          : extractions;
        const filteredGenerations = dateFrom && dateTo
          ? generations.filter(g => g.createdAt >= dateFrom && g.createdAt <= dateTo)
          : generations;
        const filteredSentiments = dateFrom && dateTo
          ? sentiments.filter(s => s.createdAt >= dateFrom && s.createdAt <= dateTo)
          : sentiments;
        
        // Procesar datos
        const extractionsByType = filteredExtractions.reduce((acc: any, ext) => {
          const type = ext.sourceType || 'unknown';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        
        const generationsByType = filteredGenerations.reduce((acc: any, gen) => {
          const type = gen.generationType || 'unknown';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        
        const sentimentDistribution = filteredSentiments.reduce((acc: any, sent) => {
          const sentiment = sent.sentiment || 'unknown';
          acc[sentiment] = (acc[sentiment] || 0) + 1;
          return acc;
        }, {});
        
        // Timeline de actividad (últimos 7 días)
        const getLast7Days = () => {
          const days = [];
          const endDate = dateTo ? new Date(dateTo) : new Date();
          for (let i = 6; i >= 0; i--) {
            const date = new Date(endDate);
            date.setDate(date.getDate() - i);
            days.push(date.toISOString().split('T')[0]);
          }
          return days;
        };
        
        const last7Days = getLast7Days();
        const activityData = last7Days.map(day => {
          const extractionsCount = filteredExtractions.filter(e => 
            e.createdAt.toISOString().split('T')[0] === day
          ).length;
          const generationsCount = filteredGenerations.filter(g => 
            g.createdAt.toISOString().split('T')[0] === day
          ).length;
          
          return {
            date: new Date(day).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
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
          dateRange: dateFrom && dateTo ? {
            from: dateFrom.toISOString(),
            to: dateTo.toISOString(),
          } : undefined,
        };
        
        const pdfBuffer = await generateAnalyticsReport(reportData);
        
        // Guardar en S3
        const { storagePut } = await import("./storage");
        const fileName = `reporte-analytics-${Date.now()}.pdf`;
        const { url } = await storagePut(
          `reports/${ctx.user.id}/${fileName}`,
          pdfBuffer,
          'application/pdf'
        );
        
        return { url, fileName };
      }),
  }),

  sentiment: router({
    analyze: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        sourceType: z.enum(["extraction", "transcription", "text"]),
        sourceId: z.number().optional(),
        content: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { analyzeSentiment } = await import("./sentiment");
        const result = await analyzeSentiment(input.content);
        
        // Save to database
        const analysis = await db.createSentimentAnalysis({
          projectId: input.projectId,
          sourceType: input.sourceType,
          sourceId: input.sourceId || null,
          content: input.content,
          sentiment: result.sentiment,
          confidence: result.confidence,
          emotions: JSON.stringify(result.emotions),
          keywords: JSON.stringify(result.keywords),
          userId: ctx.user.id,
        });
        
        return {
          ...analysis,
          emotions: result.emotions,
          keywords: result.keywords,
          summary: result.summary,
        };
      }),

    list: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getSentimentAnalysesByUserId(ctx.user.id, input.projectId);
      }),
  }),

  // ============ WEB INTEGRATIONS ROUTER ============
  webIntegrations: router({
    create: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        platform: z.enum(["wordpress", "prestashop", "custom"]),
        name: z.string(),
        url: z.string().url(),
        credentials: z.record(z.string(), z.any()),
        config: z.record(z.string(), z.any()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.createWebIntegration({
          ...input,
          credentials: JSON.stringify(input.credentials),
          config: input.config ? JSON.stringify(input.config) : null,
          userId: ctx.user.id,
        });
      }),

    list: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getWebIntegrationsByUserId(ctx.user.id, input.projectId);
      }),

    test: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const integration = await db.getWebIntegrationById(input.id);
        if (!integration || integration.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        const { WordPressClient, PrestaShopClient } = await import("./webIntegrations");
        const credentials = JSON.parse(integration.credentials || "{}");

        try {
          if (integration.platform === "wordpress") {
            const client = new WordPressClient(credentials);
            await client.getSiteInfo();
          } else if (integration.platform === "prestashop") {
            const client = new PrestaShopClient(credentials);
            await client.getProducts({ limit: 1 });
          }

          await db.updateWebIntegration(input.id, {
            status: "active",
            lastSync: new Date(),
          });

          return { success: true };
        } catch (error) {
          await db.updateWebIntegration(input.id, {
            status: "error",
          });
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: error instanceof Error ? error.message : "Test failed",
          });
        }
      }),
  }),

  // ============ WEB AUTOMATION ROUTER ============
  webAutomation: router({
    execute: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        integrationId: z.number().optional(),
        name: z.string(),
        url: z.string().url(),
        actions: z.array(z.object({
          type: z.enum(["navigate", "click", "type", "select", "wait", "screenshot", "extract"]),
          selector: z.string().optional(),
          value: z.string().optional(),
          timeout: z.number().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create automation record
        const automation = await db.createWebAutomation({
          projectId: input.projectId,
          integrationId: input.integrationId || null,
          name: input.name,
          url: input.url,
          actions: JSON.stringify(input.actions),
          userId: ctx.user.id,
        });

        // Execute automation
        const { runWebAutomation } = await import("./webAutomation");
        try {
          await db.updateWebAutomation(automation.id, { status: "running" });
          const result = await runWebAutomation(input.url, input.actions);

          await db.updateWebAutomation(automation.id, {
            status: result.success ? "completed" : "failed",
            result: JSON.stringify(result.data),
            error: result.error || null,
            completedAt: new Date(),
          });

          return {
            id: automation.id,
            ...result,
          };
        } catch (error) {
          await db.updateWebAutomation(automation.id, {
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown error",
            completedAt: new Date(),
          });
          throw error;
        }
      }),

    list: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getWebAutomationsByUserId(ctx.user.id, input.projectId);
      }),
  }),

  // ============ CUSTOM TEMPLATES ROUTER ============
  customTemplates: router({
    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        category: z.enum(["code", "config", "document", "api"]),
        language: z.string().optional(),
        template: z.string(),
        variables: z.array(z.object({
          name: z.string(),
          type: z.string(),
          default: z.any().optional(),
          required: z.boolean(),
        })).optional(),
        conditions: z.any().optional(),
        isPublic: z.boolean().optional(),
      }))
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
      .input(z.object({
        category: z.enum(["code", "config", "document", "api"]).optional(),
        includePublic: z.boolean().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getCustomTemplatesByUserId(ctx.user.id, input.category, input.includePublic);
      }),

    render: protectedProcedure
      .input(z.object({
        id: z.number(),
        variables: z.record(z.string(), z.any()),
      }))
      .mutation(async ({ input, ctx }) => {
        const template = await db.getCustomTemplateById(input.id);
        if (!template) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        if (template.userId !== ctx.user.id && template.isPublic !== 1) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        // Simple template rendering (replace {{variable}} with values)
        let rendered = template.template;
        for (const [key, value] of Object.entries(input.variables)) {
          const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g");
          rendered = rendered.replace(regex, String(value));
        }

        // Increment usage count
        await db.updateCustomTemplate(input.id, {
          usageCount: template.usageCount + 1,
        });

        return { rendered };
      }),
  }),

  // ============ NOTIFICATIONS ROUTER ============
  notifications: router({
    list: protectedProcedure
      .input(z.object({
        unreadOnly: z.boolean().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getNotificationsByUserId(ctx.user.id, input.unreadOnly);
      }),

    unreadCount: protectedProcedure
      .query(async ({ ctx }) => {
        return db.getUnreadNotificationCount(ctx.user.id);
      }),

    markAsRead: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.markNotificationAsRead(input.id);
        return { success: true };
      }),

    markAllAsRead: protectedProcedure
      .mutation(async ({ ctx }) => {
        await db.markAllNotificationsAsRead(ctx.user.id);
        return { success: true };
      }),
  }),

  // ============ FAVORITES ROUTER ============
  favorites: router({
    add: protectedProcedure
      .input(z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.addFavorite({
          userId: ctx.user.id,
          itemType: input.itemType,
          itemId: input.itemId,
        });
      }),

    remove: protectedProcedure
      .input(z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.removeFavorite(ctx.user.id, input.itemType, input.itemId);
        return { success: true };
      }),

    list: protectedProcedure
      .input(z.object({
        itemType: z.enum(["project", "template", "automation"]).optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getFavoritesByUserId(ctx.user.id, input.itemType);
      }),

    check: protectedProcedure
      .input(z.object({
        itemType: z.enum(["project", "template", "automation"]),
        itemId: z.number(),
      }))
      .query(async ({ input, ctx }) => {
        const isFav = await db.isFavorite(ctx.user.id, input.itemType, input.itemId);
        return { isFavorite: isFav };
      }),
  }),

  // ============ DIAGNOSTICS ROUTER ============
  diagnostics: router({
    run: protectedProcedure
      .input(z.object({
        diagnosticType: z.enum(["system", "web", "app", "hardware"]),
        target: z.string().optional(),
        projectId: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { diagnoseWebsite, diagnoseSystem, diagnoseApp, diagnoseHardware } = await import("./diagnostics");

        // Create diagnostic record
        const diagnostic = await db.createDiagnostic({
          userId: ctx.user.id,
          projectId: input.projectId || null,
          diagnosticType: input.diagnosticType,
          target: input.target || input.diagnosticType,
          status: "running",
        });

        try {
          let result;
          switch (input.diagnosticType) {
            case "web":
              if (!input.target) throw new Error("Target URL required for web diagnosis");
              result = await diagnoseWebsite(input.target);
              break;
            case "system":
              result = await diagnoseSystem();
              break;
            case "app":
              if (!input.target) throw new Error("Target URL required for app diagnosis");
              result = await diagnoseApp(input.target);
              break;
            case "hardware":
              result = await diagnoseHardware();
              break;
            default:
              throw new Error("Invalid diagnostic type");
          }

          await db.updateDiagnostic(diagnostic.id, {
            status: result.success ? "completed" : "failed",
            results: result.success ? JSON.stringify({ success: result.success }) : null,
            metrics: result.metrics ? JSON.stringify(result.metrics) : null,
            issues: result.issues ? JSON.stringify(result.issues) : null,
            recommendations: result.recommendations ? JSON.stringify(result.recommendations) : null,
            score: result.score || null,
            error: result.error || null,
            completedAt: new Date(),
          });

          return {
            id: diagnostic.id,
            ...result,
          };
        } catch (error) {
          await db.updateDiagnostic(diagnostic.id, {
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown error",
            completedAt: new Date(),
          });
          throw error;
        }
      }),

    list: protectedProcedure
      .input(z.object({
        diagnosticType: z.enum(["system", "web", "app", "hardware"]).optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getDiagnosticsByUserId(ctx.user.id, input.diagnosticType);
      }),

    get: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .query(async ({ input }) => {
        return db.getDiagnosticById(input.id);
      }),
  }),

  // ============ SEO ANALYSIS ROUTER ============
  seo: router({
    analyze: protectedProcedure
      .input(z.object({
        keyword: z.string().min(1).max(500),
        targetUrl: z.string().optional(),
        projectId: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { analyzeKeyword } = await import("./services/seo");

        // Create SEO analysis record
        const analysis = await db.createSeoAnalysis({
          userId: ctx.user.id,
          projectId: input.projectId || null,
          keyword: input.keyword,
          status: "processing",
        });

        try {
          const result = await analyzeKeyword(input.keyword, input.targetUrl);

          if (!result.success) {
            await db.updateSeoAnalysis(analysis.id, {
              status: "failed",
              errorMessage: result.error || "Analysis failed",
            });
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error || "Analysis failed" });
          }

          await db.updateSeoAnalysis(analysis.id, {
            status: "completed",
            searchVolume: result.searchVolume || null,
            competition: result.competition || null,
            cpc: result.cpc || null,
            trend: result.trend || null,
            trendData: result.trendData ? JSON.stringify(result.trendData) : null,
            ranking: result.ranking || null,
            relatedKeywords: result.relatedKeywords ? JSON.stringify(result.relatedKeywords) : null,
            suggestions: result.suggestions ? JSON.stringify(result.suggestions) : null,
            metrics: result.metrics ? JSON.stringify(result.metrics) : null,
          });

          return {
            id: analysis.id,
            ...result,
          };
        } catch (error) {
          await db.updateSeoAnalysis(analysis.id, {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Unknown error",
          });
          throw error;
        }
      }),

    compare: protectedProcedure
      .input(z.object({
        keywords: z.array(z.string()).min(1).max(10),
      }))
      .mutation(async ({ input }) => {
        const { compareKeywords } = await import("./services/seo");
        return compareKeywords(input.keywords);
      }),

    suggestions: protectedProcedure
      .input(z.object({
        seedKeyword: z.string().min(1),
        count: z.number().min(1).max(20).optional(),
      }))
      .mutation(async ({ input }) => {
        const { getKeywordSuggestions } = await import("./services/seo");
        return getKeywordSuggestions(input.seedKeyword, input.count);
      }),

    list: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
      }))
      .query(async ({ input, ctx }) => {
        return db.getSeoAnalysesByUserId(ctx.user.id, input.projectId);
      }),

    get: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .query(async ({ input }) => {
        return db.getSeoAnalysisById(input.id);
      }),

    delete: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.deleteSeoAnalysis(input.id);
        return { success: true };
      }),

    exportPdf: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .query(async ({ input }) => {
        const analysis = await db.getSeoAnalysisById(input.id);
        if (!analysis) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Analysis not found" });
        }

        const { prepareSeoReportData, formatReportData } = await import("./services/pdfGenerator");
        
        const reportData = prepareSeoReportData({
          keyword: analysis.keyword,
          searchVolume: analysis.searchVolume,
          competition: analysis.competition,
          cpc: analysis.cpc,
          trend: analysis.trend,
          ranking: analysis.ranking,
          trendData: analysis.trendData ? JSON.parse(analysis.trendData) : null,
          relatedKeywords: analysis.relatedKeywords ? JSON.parse(analysis.relatedKeywords) : null,
          suggestions: analysis.suggestions ? JSON.parse(analysis.suggestions) : null,
          metrics: analysis.metrics ? JSON.parse(analysis.metrics) : null,
        });

        return {
          reportData,
          textContent: formatReportData(reportData),
        };
      }),
  }),

  alerts: router({
    list: protectedProcedure
      .input(z.object({
        isRead: z.enum(["yes", "no"]).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
      }))
      .query(async ({ ctx, input }) => {
        return db.listAlerts(ctx.user.id, input);
      }),

    unreadCount: protectedProcedure
      .query(async ({ ctx }) => {
        return db.getUnreadAlertsCount(ctx.user.id);
      }),

    markAsRead: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.markAlertAsRead(input.id);
        return { success: true };
      }),

    markAllAsRead: protectedProcedure
      .mutation(async ({ ctx }) => {
        await db.markAllAlertsAsRead(ctx.user.id);
        return { success: true };
      }),

    resolve: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.resolveAlert(input.id);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.deleteAlert(input.id);
        return { success: true };
      }),
  }),

  shares: router({
    create: protectedProcedure
      .input(z.object({
        sharedWithId: z.number(),
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
        permission: z.enum(["view", "edit"]).default("view"),
      }))
      .mutation(async ({ ctx, input }) => {
        return db.createShare({
          ownerId: ctx.user.id,
          ...input,
        });
      }),

    list: protectedProcedure
      .input(z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]).optional(),
        asOwner: z.boolean().optional(),
      }))
      .query(async ({ ctx, input }) => {
        return db.listShares(ctx.user.id, input);
      }),

    delete: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.deleteShare(input.id);
        return { success: true };
      }),
  }),

  comments: router({
    create: protectedProcedure
      .input(z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
        content: z.string().min(1),
        parentId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return db.createComment({
          userId: ctx.user.id,
          ...input,
        });
      }),

    list: protectedProcedure
      .input(z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template"]),
        resourceId: z.number(),
      }))
      .query(async ({ input }) => {
        return db.listComments(input.resourceType, input.resourceId);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        content: z.string().min(1),
      }))
      .mutation(async ({ input }) => {
        await db.updateComment(input.id, input.content);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.deleteComment(input.id);
        return { success: true };
      }),
  }),

  activity: router({
    register: protectedProcedure
      .input(z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template", "automation"]),
        resourceId: z.number(),
        action: z.enum(["access", "create", "edit", "delete", "share", "comment", "favorite"]),
        metadata: z.record(z.string(), z.any()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return db.createActivityLog({
          userId: ctx.user.id,
          resourceType: input.resourceType as "project" | "diagnostic" | "seo" | "template" | "automation",
          resourceId: input.resourceId,
          action: input.action as "access" | "create" | "edit" | "delete" | "share" | "comment" | "favorite",
          metadata: input.metadata ? JSON.stringify(input.metadata) : null,
        });
      }),

    getByResource: protectedProcedure
      .input(z.object({
        resourceType: z.enum(["project", "diagnostic", "seo", "template", "automation"]),
        resourceId: z.number(),
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ input }) => {
        const logs = await db.getActivityLogsByResource(
          input.resourceType,
          input.resourceId,
          input.limit
        );
        return logs;
      }),

    getByUser: protectedProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ ctx, input }) => {
        const logs = await db.getActivityLogsByUser(ctx.user.id, input.limit);
        return logs;
      }),

    getRecent: protectedProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ input }) => {
        const logs = await db.getRecentActivity(input.limit);
        return logs;
      }),

    getByAction: protectedProcedure
      .input(z.object({
        action: z.enum(["access", "create", "edit", "delete", "share", "comment", "favorite"]),
        limit: z.number().min(1).max(100).default(50),
      }))
      .query(async ({ input }) => {
        const logs = await db.getActivityLogsByAction(input.action, input.limit);
        return logs;
      }),
  }),

  // Router de búsqueda global
  search: router({
    global: protectedProcedure
      .input(z.object({
        query: z.string().min(1).max(100),
        limit: z.number().min(1).max(50).default(20),
      }))
      .query(async ({ ctx, input }) => {
        const searchTerm = `%${input.query.toLowerCase()}%`;
        const userId = ctx.user.id;
        
        // Buscar en proyectos
        const projects = await db.searchProjects(userId, searchTerm, input.limit);
        
        // Buscar en plantillas
        const templates = await db.searchTemplates(userId, searchTerm, input.limit);
        
        // Buscar en automatizaciones
        const automations = await db.searchAutomations(userId, searchTerm, input.limit);
        
        // Buscar en análisis SEO
        const seoAnalyses = await db.searchSeoAnalyses(userId, searchTerm, input.limit);
        
        return {
          projects,
          templates,
          automations,
          seoAnalyses,
          totalResults: projects.length + templates.length + automations.length + seoAnalyses.length
        };
      }),
  }),

  // Router de exportación masiva
  export: router({
    projects: protectedProcedure
      .input(z.object({
        projectIds: z.array(z.number()).min(1).max(50),
      }))
      .mutation(async ({ ctx, input }) => {
        const { exportProjectsToZip } = await import('./services/bulkExport');
        
        // Obtener proyectos
        const projects = await Promise.all(
          input.projectIds.map(async (id) => {
            const project = await db.getProjectById(id);
            if (!project || project.userId !== ctx.user.id) {
              return null;
            }
            return {
              id: project.id,
              name: project.name,
              data: project,
            };
          })
        );
        
        const validProjects = projects.filter((p): p is NonNullable<typeof p> => p !== null);
        
        if (validProjects.length === 0) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'No se encontraron proyectos válidos' });
        }
        
        // Generar ZIP
        const zipBuffer = await exportProjectsToZip(validProjects);
        
        // Convertir a base64 para enviar al cliente
        return {
          filename: `proyectos_${new Date().toISOString().split('T')[0]}.zip`,
          data: zipBuffer.toString('base64'),
          count: validProjects.length,
        };
      }),

    seoAnalyses: protectedProcedure
      .input(z.object({
        analysisIds: z.array(z.number()).min(1).max(50),
      }))
      .mutation(async ({ ctx, input }) => {
        const { exportSeoAnalysesToZip } = await import('./services/bulkExport');
        
        // Obtener análisis SEO
        const analyses = await Promise.all(
          input.analysisIds.map(async (id) => {
            const analysis = await db.getSeoAnalysisById(id);
            if (!analysis || analysis.userId !== ctx.user.id) {
              return null;
            }
            return {
              id: analysis.id,
              name: analysis.keyword,
              data: analysis,
            };
          })
        );
        
        const validAnalyses = analyses.filter((a): a is NonNullable<typeof a> => a !== null);
        
        if (validAnalyses.length === 0) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'No se encontraron análisis válidos' });
        }
        
        // Generar ZIP
        const zipBuffer = await exportSeoAnalysesToZip(validAnalyses);
        
        // Convertir a base64 para enviar al cliente
        return {
          filename: `analisis_seo_${new Date().toISOString().split('T')[0]}.zip`,
          data: zipBuffer.toString('base64'),
          count: validAnalyses.length,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
