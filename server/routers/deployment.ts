/**
 * Router de Despliegue - Gestión del servidor en hosting propio
 * Solo accesible por el creador/administrador
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as deploymentService from "../services/deployment";

// Middleware de verificación de creador
const creatorProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const ownerOpenId = process.env.OWNER_OPEN_ID;
  if (ctx.user.openId !== ownerOpenId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Solo el administrador puede gestionar el despliegue",
    });
  }
  return next();
});

export const deploymentRouter = router({
  /**
   * Obtiene estado completo del servidor
   */
  getStatus: creatorProcedure.query(async () => {
    return deploymentService.getServerStatus();
  }),

  /**
   * Obtiene estado de Git
   */
  getGitStatus: creatorProcedure.query(async () => {
    return deploymentService.getGitStatus();
  }),

  /**
   * Verifica salud del sistema
   */
  healthCheck: creatorProcedure.query(async () => {
    return deploymentService.healthCheck();
  }),

  /**
   * Obtiene historial de despliegues
   */
  getHistory: creatorProcedure.query(async () => {
    return deploymentService.getDeploymentHistory();
  }),

  /**
   * Actualiza código desde Git
   */
  gitPull: creatorProcedure.mutation(async () => {
    const result = await deploymentService.pullLatestChanges();

    await deploymentService.logDeployment({
      type: "git_pull",
      success: result.success,
      message: result.message,
      duration: result.duration,
    });

    return result;
  }),

  /**
   * Instala/actualiza dependencias
   */
  installDependencies: creatorProcedure.mutation(async () => {
    const result = await deploymentService.installDependencies();

    await deploymentService.logDeployment({
      type: "install_deps",
      success: result.success,
      message: result.message,
      duration: result.duration,
    });

    return result;
  }),

  /**
   * Ejecuta migraciones de BD
   */
  runMigrations: creatorProcedure.mutation(async () => {
    const result = await deploymentService.runDatabaseMigrations();

    await deploymentService.logDeployment({
      type: "db_migrations",
      success: result.success,
      message: result.message,
      duration: result.duration,
    });

    return result;
  }),

  /**
   * Construye el proyecto
   */
  build: creatorProcedure.mutation(async () => {
    const result = await deploymentService.buildProject();

    await deploymentService.logDeployment({
      type: "build",
      success: result.success,
      message: result.message,
      duration: result.duration,
    });

    return result;
  }),

  /**
   * Reinicia servicios PM2
   */
  restartServices: creatorProcedure
    .input(
      z.object({
        processName: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await deploymentService.restartServices(input.processName);

      await deploymentService.logDeployment({
        type: "restart",
        success: result.success,
        message: result.message,
        duration: result.duration,
      });

      return result;
    }),

  /**
   * Obtiene logs de un proceso
   */
  getLogs: creatorProcedure
    .input(
      z.object({
        processName: z.string(),
        lines: z.number().min(10).max(1000).default(100),
      })
    )
    .query(async ({ input }) => {
      return deploymentService.getLogs(input.processName, input.lines);
    }),

  /**
   * Ejecuta despliegue completo (pull -> install -> migrate -> build -> restart)
   */
  fullDeploy: creatorProcedure.mutation(async () => {
    const result = await deploymentService.fullDeploy();

    await deploymentService.logDeployment({
      type: "full_deploy",
      success: result.success,
      message: result.success
        ? "Despliegue completo exitoso"
        : "Despliegue fallido",
      duration: result.totalDuration,
    });

    return result;
  }),

  /**
   * Ejecuta comando personalizado (solo para emergencias)
   * MUY RESTRINGIDO - solo comandos seguros predefinidos
   */
  runCommand: creatorProcedure
    .input(
      z.object({
        command: z.enum([
          "pm2 status",
          "pm2 logs --lines 50",
          "git status",
          "git log -5 --oneline",
          "df -h",
          "free -h",
          "uptime",
        ]),
      })
    )
    .mutation(async ({ input }) => {
      const { exec } = require("child_process");
      const { promisify } = require("util");
      const execAsync = promisify(exec);

      try {
        const { stdout, stderr } = await execAsync(input.command, {
          timeout: 15000,
        });
        return {
          success: true,
          output: stdout + (stderr ? `\n${stderr}` : ""),
        };
      } catch (error) {
        return {
          success: false,
          output: error instanceof Error ? error.message : "Error desconocido",
        };
      }
    }),
});
