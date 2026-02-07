/**
 * Routers modulares de tRPC
 * Este archivo combina todos los routers en un solo appRouter
 */

import { systemRouter } from "../_core/systemRouter";
import { router } from "../_core/trpc";

// Importar todos los routers modulares
import { authRouter } from "./auth";
import { projectsRouter } from "./projects";
import { extractionsRouter } from "./extractions";
import { generationsRouter } from "./generations";
import { templatesRouter } from "./templates";
import { chatRouter } from "./chat";
import { voiceRouter } from "./voice";
import { imageRouter } from "./image";
import { analyticsRouter } from "./analytics";
import { sentimentRouter } from "./sentiment";
import { webIntegrationsRouter } from "./webIntegrations";
import { webAutomationRouter } from "./webAutomation";
import { customTemplatesRouter } from "./customTemplates";
import { notificationsRouter } from "./notifications";
import { favoritesRouter } from "./favorites";
import { diagnosticsRouter } from "./diagnostics";
import { seoRouter } from "./seo";
import { alertsRouter } from "./alerts";
import { sharesRouter } from "./shares";
import { commentsRouter } from "./comments";
import { activityRouter } from "./activity";
import { searchRouter } from "./search";
import { exportRouter } from "./export";
import { autoImprovementRouter } from "./autoImprovement";
import { adminRouter } from "./admin";
import { noabotRouter } from "./noabot";
import { googleApisRouter } from "./googleApis";
import { deploymentRouter } from "./deployment";

/**
 * Router principal de la aplicación
 * Combina todos los routers modulares
 */
export const appRouter = router({
  // Sistema
  system: systemRouter,

  // Autenticación
  auth: authRouter,

  // Gestión de proyectos
  projects: projectsRouter,

  // Extracción de contenido
  extractions: extractionsRouter,

  // Generación de código/configuraciones
  generations: generationsRouter,

  // Plantillas
  templates: templatesRouter,

  // Chat con IA
  chat: chatRouter,

  // Reconocimiento de voz
  voice: voiceRouter,

  // Reconocimiento de imágenes
  image: imageRouter,

  // Analytics y reportes
  analytics: analyticsRouter,

  // Análisis de sentimiento
  sentiment: sentimentRouter,

  // Integraciones web (WordPress, PrestaShop)
  webIntegrations: webIntegrationsRouter,

  // Automatización web
  webAutomation: webAutomationRouter,

  // Plantillas personalizadas
  customTemplates: customTemplatesRouter,

  // Notificaciones
  notifications: notificationsRouter,

  // Favoritos
  favorites: favoritesRouter,

  // Diagnósticos
  diagnostics: diagnosticsRouter,

  // SEO (análisis, rank tracking, auditorías, competidores, backlinks, contenido)
  seo: seoRouter,

  // Alertas
  alerts: alertsRouter,

  // Compartir recursos
  shares: sharesRouter,

  // Comentarios
  comments: commentsRouter,

  // Historial de actividad
  activity: activityRouter,

  // Búsqueda global
  search: searchRouter,

  // Exportación masiva
  export: exportRouter,

  // Sistema de auto-mejora (solo creador)
  autoImprovement: autoImprovementRouter,

  // Administración (solo creador)
  admin: adminRouter,

  // NoaBot - Web scraping inteligente
  noabot: noabotRouter,

  // Google APIs (Ads, Search Console, Trends, Analytics)
  google: googleApisRouter,

  // Despliegue y gestión del servidor
  deployment: deploymentRouter,
});

// Exportar tipo del router para el cliente
export type AppRouter = typeof appRouter;
