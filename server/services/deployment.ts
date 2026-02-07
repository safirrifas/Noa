/**
 * Servicio de Despliegue - Gestión del servidor en hosting propio
 *
 * Permite:
 * - Ver estado del servidor (PM2, memoria, disco)
 * - Actualizar código desde Git
 * - Reiniciar servicios
 * - Ver logs en tiempo real
 * - Ejecutar migraciones de BD
 * - Gestionar dependencias
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

const execAsync = promisify(exec);

// Detectar raíz del proyecto
function getProjectRoot(): string {
  if (process.env.NOA_PROJECT_ROOT) {
    return process.env.NOA_PROJECT_ROOT;
  }
  let currentDir = __dirname;
  while (currentDir !== path.dirname(currentDir)) {
    const packagePath = path.join(currentDir, "package.json");
    try {
      if (require("fs").existsSync(packagePath)) {
        const pkg = JSON.parse(require("fs").readFileSync(packagePath, "utf-8"));
        if (pkg.name === "noa" || pkg.name === "@noa/app") {
          return currentDir;
        }
      }
    } catch {
      // Continuar
    }
    currentDir = path.dirname(currentDir);
  }
  return process.cwd();
}

const PROJECT_ROOT = getProjectRoot();

export interface ServerStatus {
  hostname: string;
  platform: string;
  uptime: number;
  loadAverage: number[];
  memory: {
    total: number;
    used: number;
    free: number;
    percentUsed: number;
  };
  disk: {
    total: number;
    used: number;
    free: number;
    percentUsed: number;
  } | null;
  nodeVersion: string;
  projectRoot: string;
  pm2Processes: PM2Process[];
}

export interface PM2Process {
  name: string;
  id: number;
  status: string;
  cpu: number;
  memory: number;
  uptime: number;
  restarts: number;
}

export interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  hasChanges: boolean;
  lastCommit: {
    hash: string;
    message: string;
    author: string;
    date: string;
  };
  remoteUrl: string;
}

export interface DeploymentResult {
  success: boolean;
  message: string;
  output?: string;
  errors?: string[];
  duration: number;
}

/**
 * Obtiene el estado completo del servidor
 */
export async function getServerStatus(): Promise<ServerStatus> {
  const [diskInfo, pm2Processes] = await Promise.all([getDiskUsage(), getPM2Status()]);

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  return {
    hostname: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    uptime: os.uptime(),
    loadAverage: os.loadavg(),
    memory: {
      total: totalMem,
      used: usedMem,
      free: freeMem,
      percentUsed: (usedMem / totalMem) * 100,
    },
    disk: diskInfo,
    nodeVersion: process.version,
    projectRoot: PROJECT_ROOT,
    pm2Processes,
  };
}

/**
 * Obtiene uso de disco
 */
async function getDiskUsage(): Promise<ServerStatus["disk"]> {
  try {
    const { stdout } = await execAsync("df -B1 / | tail -1", { timeout: 5000 });
    const parts = stdout.trim().split(/\s+/);
    if (parts.length >= 4) {
      const total = parseInt(parts[1]);
      const used = parseInt(parts[2]);
      const free = parseInt(parts[3]);
      return {
        total,
        used,
        free,
        percentUsed: (used / total) * 100,
      };
    }
  } catch {
    // No disponible en algunos sistemas
  }
  return null;
}

/**
 * Obtiene estado de procesos PM2
 */
async function getPM2Status(): Promise<PM2Process[]> {
  try {
    const { stdout } = await execAsync("pm2 jlist", { timeout: 10000 });
    const processes = JSON.parse(stdout);
    return processes.map((p: any) => ({
      name: p.name,
      id: p.pm_id,
      status: p.pm2_env?.status || "unknown",
      cpu: p.monit?.cpu || 0,
      memory: p.monit?.memory || 0,
      uptime: p.pm2_env?.pm_uptime ? Date.now() - p.pm2_env.pm_uptime : 0,
      restarts: p.pm2_env?.restart_time || 0,
    }));
  } catch {
    return [];
  }
}

/**
 * Obtiene estado de Git
 */
export async function getGitStatus(): Promise<GitStatus> {
  const execInProject = (cmd: string) =>
    execAsync(cmd, { cwd: PROJECT_ROOT, timeout: 10000 });

  try {
    // Fetch remoto para obtener info actualizada
    await execInProject("git fetch origin 2>/dev/null || true");

    const [branchResult, aheadBehind, statusResult, logResult, remoteResult] =
      await Promise.all([
        execInProject("git rev-parse --abbrev-ref HEAD"),
        execInProject(
          "git rev-list --left-right --count HEAD...@{upstream} 2>/dev/null || echo '0\t0'"
        ),
        execInProject("git status --porcelain"),
        execInProject('git log -1 --format="%H|%s|%an|%ai"'),
        execInProject("git remote get-url origin 2>/dev/null || echo 'unknown'"),
      ]);

    const [ahead, behind] = aheadBehind.stdout.trim().split("\t").map(Number);
    const [hash, message, author, date] = logResult.stdout.trim().split("|");

    return {
      branch: branchResult.stdout.trim(),
      ahead: ahead || 0,
      behind: behind || 0,
      hasChanges: statusResult.stdout.trim().length > 0,
      lastCommit: {
        hash: hash.substring(0, 8),
        message,
        author,
        date,
      },
      remoteUrl: remoteResult.stdout.trim(),
    };
  } catch (error) {
    return {
      branch: "unknown",
      ahead: 0,
      behind: 0,
      hasChanges: false,
      lastCommit: {
        hash: "unknown",
        message: "No disponible",
        author: "unknown",
        date: new Date().toISOString(),
      },
      remoteUrl: "unknown",
    };
  }
}

/**
 * Actualiza código desde Git (pull)
 */
export async function pullLatestChanges(): Promise<DeploymentResult> {
  const startTime = Date.now();
  try {
    const { stdout, stderr } = await execAsync("git pull origin HEAD", {
      cwd: PROJECT_ROOT,
      timeout: 60000,
    });

    return {
      success: true,
      message: "Código actualizado exitosamente",
      output: stdout + (stderr ? `\n${stderr}` : ""),
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      message: "Error al actualizar código",
      errors: [error instanceof Error ? error.message : "Error desconocido"],
      duration: Date.now() - startTime,
    };
  }
}

/**
 * Instala/actualiza dependencias
 */
export async function installDependencies(): Promise<DeploymentResult> {
  const startTime = Date.now();
  try {
    const { stdout, stderr } = await execAsync("pnpm install --frozen-lockfile", {
      cwd: PROJECT_ROOT,
      timeout: 120000,
    });

    return {
      success: true,
      message: "Dependencias instaladas exitosamente",
      output: stdout + (stderr ? `\n${stderr}` : ""),
      duration: Date.now() - startTime,
    };
  } catch (error) {
    // Intentar sin frozen-lockfile si falla
    try {
      const { stdout, stderr } = await execAsync("pnpm install", {
        cwd: PROJECT_ROOT,
        timeout: 120000,
      });

      return {
        success: true,
        message: "Dependencias instaladas (con actualización de lockfile)",
        output: stdout + (stderr ? `\n${stderr}` : ""),
        duration: Date.now() - startTime,
      };
    } catch (retryError) {
      return {
        success: false,
        message: "Error al instalar dependencias",
        errors: [retryError instanceof Error ? retryError.message : "Error desconocido"],
        duration: Date.now() - startTime,
      };
    }
  }
}

/**
 * Ejecuta migraciones de base de datos
 */
export async function runDatabaseMigrations(): Promise<DeploymentResult> {
  const startTime = Date.now();
  try {
    const { stdout, stderr } = await execAsync("pnpm db:push", {
      cwd: PROJECT_ROOT,
      timeout: 60000,
    });

    return {
      success: true,
      message: "Migraciones ejecutadas exitosamente",
      output: stdout + (stderr ? `\n${stderr}` : ""),
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      message: "Error al ejecutar migraciones",
      errors: [error instanceof Error ? error.message : "Error desconocido"],
      duration: Date.now() - startTime,
    };
  }
}

/**
 * Construye el proyecto (build)
 */
export async function buildProject(): Promise<DeploymentResult> {
  const startTime = Date.now();
  try {
    const { stdout, stderr } = await execAsync("pnpm build", {
      cwd: PROJECT_ROOT,
      timeout: 300000, // 5 minutos
    });

    return {
      success: true,
      message: "Proyecto construido exitosamente",
      output: stdout + (stderr ? `\n${stderr}` : ""),
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      message: "Error al construir proyecto",
      errors: [error instanceof Error ? error.message : "Error desconocido"],
      duration: Date.now() - startTime,
    };
  }
}

/**
 * Reinicia servicios PM2
 */
export async function restartServices(
  processName?: string
): Promise<DeploymentResult> {
  const startTime = Date.now();
  try {
    const cmd = processName ? `pm2 restart ${processName}` : "pm2 restart all";
    const { stdout, stderr } = await execAsync(cmd, {
      cwd: PROJECT_ROOT,
      timeout: 30000,
    });

    return {
      success: true,
      message: processName
        ? `Servicio ${processName} reiniciado`
        : "Todos los servicios reiniciados",
      output: stdout + (stderr ? `\n${stderr}` : ""),
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      message: "Error al reiniciar servicios",
      errors: [error instanceof Error ? error.message : "Error desconocido"],
      duration: Date.now() - startTime,
    };
  }
}

/**
 * Obtiene logs de PM2
 */
export async function getLogs(
  processName: string,
  lines: number = 100
): Promise<{ logs: string; errors: string }> {
  try {
    const [outLogs, errLogs] = await Promise.all([
      execAsync(`pm2 logs ${processName} --lines ${lines} --nostream 2>/dev/null`, {
        timeout: 10000,
      }).catch(() => ({ stdout: "" })),
      execAsync(
        `pm2 logs ${processName} --err --lines ${lines} --nostream 2>/dev/null`,
        { timeout: 10000 }
      ).catch(() => ({ stdout: "" })),
    ]);

    return {
      logs: outLogs.stdout || "",
      errors: errLogs.stdout || "",
    };
  } catch {
    return { logs: "", errors: "" };
  }
}

/**
 * Ejecuta despliegue completo
 */
export async function fullDeploy(): Promise<{
  success: boolean;
  steps: { name: string; result: DeploymentResult }[];
  totalDuration: number;
}> {
  const startTime = Date.now();
  const steps: { name: string; result: DeploymentResult }[] = [];

  // 1. Pull cambios
  const pullResult = await pullLatestChanges();
  steps.push({ name: "Git Pull", result: pullResult });
  if (!pullResult.success) {
    return {
      success: false,
      steps,
      totalDuration: Date.now() - startTime,
    };
  }

  // 2. Instalar dependencias
  const installResult = await installDependencies();
  steps.push({ name: "Instalar Dependencias", result: installResult });
  if (!installResult.success) {
    return {
      success: false,
      steps,
      totalDuration: Date.now() - startTime,
    };
  }

  // 3. Migraciones de BD
  const dbResult = await runDatabaseMigrations();
  steps.push({ name: "Migraciones BD", result: dbResult });
  // No fallamos si las migraciones fallan, seguimos con el build

  // 4. Build
  const buildResult = await buildProject();
  steps.push({ name: "Build", result: buildResult });
  if (!buildResult.success) {
    return {
      success: false,
      steps,
      totalDuration: Date.now() - startTime,
    };
  }

  // 5. Reiniciar servicios
  const restartResult = await restartServices();
  steps.push({ name: "Reiniciar Servicios", result: restartResult });

  return {
    success: restartResult.success,
    steps,
    totalDuration: Date.now() - startTime,
  };
}

/**
 * Obtiene historial de despliegues del archivo de log
 */
export async function getDeploymentHistory(): Promise<
  {
    timestamp: string;
    type: string;
    success: boolean;
    message: string;
    duration: number;
  }[]
> {
  const logPath = path.join(PROJECT_ROOT, "logs", "deployments.json");
  try {
    const content = await fs.readFile(logPath, "utf-8");
    return JSON.parse(content);
  } catch {
    return [];
  }
}

/**
 * Registra un despliegue en el historial
 */
export async function logDeployment(entry: {
  type: string;
  success: boolean;
  message: string;
  duration: number;
}): Promise<void> {
  const logPath = path.join(PROJECT_ROOT, "logs", "deployments.json");
  const logDir = path.dirname(logPath);

  try {
    await fs.mkdir(logDir, { recursive: true });

    let history: any[] = [];
    try {
      const content = await fs.readFile(logPath, "utf-8");
      history = JSON.parse(content);
    } catch {
      // Archivo no existe, empezar nuevo
    }

    history.unshift({
      timestamp: new Date().toISOString(),
      ...entry,
    });

    // Mantener solo últimos 100 registros
    history = history.slice(0, 100);

    await fs.writeFile(logPath, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error("[Deployment] Error guardando log:", error);
  }
}

/**
 * Verifica salud del sistema
 */
export async function healthCheck(): Promise<{
  healthy: boolean;
  checks: { name: string; ok: boolean; message: string }[];
}> {
  const checks: { name: string; ok: boolean; message: string }[] = [];

  // Check 1: Node process
  checks.push({
    name: "Node.js",
    ok: true,
    message: `Versión ${process.version}`,
  });

  // Check 2: Memoria
  const memPercent = ((os.totalmem() - os.freemem()) / os.totalmem()) * 100;
  checks.push({
    name: "Memoria",
    ok: memPercent < 90,
    message: `${memPercent.toFixed(1)}% usado`,
  });

  // Check 3: PM2
  const pm2Processes = await getPM2Status();
  const runningCount = pm2Processes.filter((p) => p.status === "online").length;
  checks.push({
    name: "PM2",
    ok: runningCount > 0,
    message: `${runningCount}/${pm2Processes.length} procesos activos`,
  });

  // Check 4: Git
  try {
    await execAsync("git status", { cwd: PROJECT_ROOT, timeout: 5000 });
    checks.push({
      name: "Git",
      ok: true,
      message: "Repositorio accesible",
    });
  } catch {
    checks.push({
      name: "Git",
      ok: false,
      message: "Repositorio no accesible",
    });
  }

  // Check 5: Base de datos (intento de conexión básico)
  try {
    // Solo verificamos que DATABASE_URL existe
    checks.push({
      name: "Base de Datos",
      ok: !!process.env.DATABASE_URL,
      message: process.env.DATABASE_URL ? "Configurada" : "No configurada",
    });
  } catch {
    checks.push({
      name: "Base de Datos",
      ok: false,
      message: "Error de conexión",
    });
  }

  return {
    healthy: checks.every((c) => c.ok),
    checks,
  };
}
