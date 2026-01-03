import lighthouse from "lighthouse";
import { launch as chromeLaunch } from "chrome-launcher";
import si from "systeminformation";
import { invokeLLM } from "./_core/llm";
import axios from "axios";

export interface DiagnosticResult {
  success: boolean;
  score?: number;
  metrics?: Record<string, any>;
  issues?: Array<{
    severity: "critical" | "high" | "medium" | "low";
    title: string;
    description: string;
  }>;
  recommendations?: string[];
  error?: string;
}

/**
 * Diagnose a website using Lighthouse
 */
export async function diagnoseWebsite(url: string): Promise<DiagnosticResult> {
  try {
    const chrome = await chromeLaunch({ chromeFlags: ["--headless"] });
    const options = {
      logLevel: "info" as const,
      output: "json" as const,
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      port: chrome.port,
    };

    const runnerResult = await lighthouse(url, options);
    await chrome.kill();

    if (!runnerResult || !runnerResult.lhr) {
      return { success: false, error: "Failed to run Lighthouse" };
    }

    const { lhr } = runnerResult;
    const categories = lhr.categories;

    // Calculate average score
    const scores = Object.values(categories).map((cat: any) => cat.score * 100);
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

    // Extract metrics
    const metrics = {
      performance: Math.round((categories.performance?.score || 0) * 100),
      accessibility: Math.round((categories.accessibility?.score || 0) * 100),
      bestPractices: Math.round((categories["best-practices"]?.score || 0) * 100),
      seo: Math.round((categories.seo?.score || 0) * 100),
      firstContentfulPaint: lhr.audits["first-contentful-paint"]?.displayValue,
      speedIndex: lhr.audits["speed-index"]?.displayValue,
      largestContentfulPaint: lhr.audits["largest-contentful-paint"]?.displayValue,
      timeToInteractive: lhr.audits["interactive"]?.displayValue,
      totalBlockingTime: lhr.audits["total-blocking-time"]?.displayValue,
      cumulativeLayoutShift: lhr.audits["cumulative-layout-shift"]?.displayValue,
    };

    // Extract issues
    const issues: any[] = [];
    Object.values(lhr.audits).forEach((audit: any) => {
      if (audit.score !== null && audit.score < 0.9 && audit.title) {
        let severity: "critical" | "high" | "medium" | "low" = "low";
        if (audit.score < 0.5) severity = "critical";
        else if (audit.score < 0.7) severity = "high";
        else if (audit.score < 0.9) severity = "medium";

        issues.push({
          severity,
          title: audit.title,
          description: audit.description || "",
        });
      }
    });

    // Generate AI recommendations
    const aiResponse = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "Eres un experto en optimización web. Analiza los resultados de Lighthouse y proporciona 5 recomendaciones específicas y accionables para mejorar el sitio web.",
        },
        {
          role: "user",
          content: `Resultados de Lighthouse para ${url}:\n\nPuntuaciones:\n- Rendimiento: ${metrics.performance}/100\n- Accesibilidad: ${metrics.accessibility}/100\n- Mejores Prácticas: ${metrics.bestPractices}/100\n- SEO: ${metrics.seo}/100\n\nMétricas clave:\n- First Contentful Paint: ${metrics.firstContentfulPaint}\n- Speed Index: ${metrics.speedIndex}\n- Largest Contentful Paint: ${metrics.largestContentfulPaint}\n- Time to Interactive: ${metrics.timeToInteractive}\n\nProblemas detectados: ${issues.length} issues\n\nProporciona 5 recomendaciones específicas.`,
        },
      ],
    });

    const recommendationsText =
      typeof aiResponse.choices[0]?.message.content === "string"
        ? aiResponse.choices[0].message.content
        : "";
    const recommendations = recommendationsText
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .slice(0, 5);

    return {
      success: true,
      score: avgScore,
      metrics,
      issues: issues.slice(0, 10), // Top 10 issues
      recommendations,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during website diagnosis",
    };
  }
}

/**
 * Diagnose system (OS, CPU, Memory, etc.)
 */
export async function diagnoseSystem(): Promise<DiagnosticResult> {
  try {
    const [cpu, mem, osInfo, disk, network] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.osInfo(),
      si.fsSize(),
      si.networkStats(),
    ]);

    const cpuLoad = await si.currentLoad();

    // Calculate health score
    const memUsagePercent = (mem.used / mem.total) * 100;
    const cpuUsagePercent = cpuLoad.currentLoad;
    const diskUsagePercent =
      disk.length > 0 ? (disk[0].used / disk[0].size) * 100 : 0;

    let score = 100;
    if (memUsagePercent > 90) score -= 30;
    else if (memUsagePercent > 80) score -= 20;
    else if (memUsagePercent > 70) score -= 10;

    if (cpuUsagePercent > 90) score -= 30;
    else if (cpuUsagePercent > 80) score -= 20;
    else if (cpuUsagePercent > 70) score -= 10;

    if (diskUsagePercent > 90) score -= 20;
    else if (diskUsagePercent > 80) score -= 10;

    const metrics = {
      os: `${osInfo.platform} ${osInfo.distro} ${osInfo.release}`,
      cpu: `${cpu.manufacturer} ${cpu.brand} (${cpu.cores} cores)`,
      cpuUsage: `${cpuUsagePercent.toFixed(1)}%`,
      memory: `${(mem.used / 1024 / 1024 / 1024).toFixed(2)} GB / ${(mem.total / 1024 / 1024 / 1024).toFixed(2)} GB`,
      memoryUsage: `${memUsagePercent.toFixed(1)}%`,
      disk: disk.length > 0 ? `${(disk[0].used / 1024 / 1024 / 1024).toFixed(2)} GB / ${(disk[0].size / 1024 / 1024 / 1024).toFixed(2)} GB` : "N/A",
      diskUsage: `${diskUsagePercent.toFixed(1)}%`,
    };

    const issues: any[] = [];
    if (memUsagePercent > 80) {
      issues.push({
        severity: memUsagePercent > 90 ? "critical" : "high",
        title: "Alto uso de memoria",
        description: `El uso de memoria está al ${memUsagePercent.toFixed(1)}%`,
      });
    }
    if (cpuUsagePercent > 80) {
      issues.push({
        severity: cpuUsagePercent > 90 ? "critical" : "high",
        title: "Alto uso de CPU",
        description: `El uso de CPU está al ${cpuUsagePercent.toFixed(1)}%`,
      });
    }
    if (diskUsagePercent > 80) {
      issues.push({
        severity: diskUsagePercent > 90 ? "critical" : "high",
        title: "Poco espacio en disco",
        description: `El disco está al ${diskUsagePercent.toFixed(1)}% de capacidad`,
      });
    }

    const recommendations = [
      memUsagePercent > 70
        ? "Considera cerrar aplicaciones no utilizadas para liberar memoria RAM"
        : null,
      cpuUsagePercent > 70
        ? "Revisa los procesos que consumen más CPU y cierra los innecesarios"
        : null,
      diskUsagePercent > 70
        ? "Limpia archivos temporales y elimina archivos innecesarios para liberar espacio"
        : null,
      "Mantén el sistema operativo y las aplicaciones actualizadas",
      "Realiza copias de seguridad periódicas de tus datos importantes",
    ].filter((r): r is string => r !== null);

    return {
      success: true,
      score: Math.max(0, Math.round(score)),
      metrics,
      issues,
      recommendations,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during system diagnosis",
    };
  }
}

/**
 * Diagnose application (check if URL is reachable, response time, etc.)
 */
export async function diagnoseApp(url: string): Promise<DiagnosticResult> {
  try {
    const startTime = Date.now();
    const response = await axios.get(url, {
      timeout: 10000,
      validateStatus: () => true, // Accept any status
    });
    const responseTime = Date.now() - startTime;

    const isHealthy = response.status >= 200 && response.status < 400;
    const score = isHealthy ? Math.max(0, 100 - responseTime / 50) : 0;

    const metrics = {
      url,
      status: response.status,
      statusText: response.statusText,
      responseTime: `${responseTime}ms`,
      contentType: response.headers["content-type"] || "unknown",
      contentLength: response.headers["content-length"] || "unknown",
    };

    const issues: any[] = [];
    if (!isHealthy) {
      issues.push({
        severity: "critical",
        title: "Aplicación no disponible",
        description: `La aplicación respondió con código ${response.status}`,
      });
    }
    if (responseTime > 3000) {
      issues.push({
        severity: "high",
        title: "Tiempo de respuesta lento",
        description: `La aplicación tardó ${responseTime}ms en responder`,
      });
    } else if (responseTime > 1000) {
      issues.push({
        severity: "medium",
        title: "Tiempo de respuesta moderado",
        description: `La aplicación tardó ${responseTime}ms en responder`,
      });
    }

    const recommendations = [
      !isHealthy ? "Verifica que la aplicación esté en ejecución y accesible" : null,
      responseTime > 1000
        ? "Optimiza el rendimiento del servidor y reduce el tiempo de respuesta"
        : null,
      "Implementa monitoreo continuo para detectar problemas tempranamente",
      "Configura alertas para recibir notificaciones de caídas del servicio",
      "Considera usar un CDN para mejorar los tiempos de respuesta globales",
    ].filter((r): r is string => r !== null);

    return {
      success: true,
      score: Math.round(score),
      metrics,
      issues,
      recommendations,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error during application diagnosis",
    };
  }
}

/**
 * Diagnose hardware
 */
export async function diagnoseHardware(): Promise<DiagnosticResult> {
  try {
    const [cpu, mem, disk, graphics, battery] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.fsSize(),
      si.graphics(),
      si.battery(),
    ]);

    const cpuTemp = await si.cpuTemperature();

    let score = 100;
    const issues: any[] = [];

    // Check CPU temperature
    if (cpuTemp.main && cpuTemp.main > 80) {
      score -= 30;
      issues.push({
        severity: "critical",
        title: "Temperatura de CPU alta",
        description: `La CPU está a ${cpuTemp.main}°C`,
      });
    } else if (cpuTemp.main && cpuTemp.main > 70) {
      score -= 15;
      issues.push({
        severity: "high",
        title: "Temperatura de CPU elevada",
        description: `La CPU está a ${cpuTemp.main}°C`,
      });
    }

    // Check disk health
    const totalDiskSpace = disk.reduce((sum, d) => sum + d.size, 0);
    const usedDiskSpace = disk.reduce((sum, d) => sum + d.used, 0);
    const diskUsagePercent = (usedDiskSpace / totalDiskSpace) * 100;

    if (diskUsagePercent > 90) {
      score -= 20;
      issues.push({
        severity: "high",
        title: "Espacio en disco crítico",
        description: `Los discos están al ${diskUsagePercent.toFixed(1)}% de capacidad`,
      });
    }

    // Check battery (if available)
    if (battery.hasBattery && battery.percent < 20 && !battery.isCharging) {
      issues.push({
        severity: "medium",
        title: "Batería baja",
        description: `La batería está al ${battery.percent}%`,
      });
    }

    const metrics = {
      cpu: `${cpu.manufacturer} ${cpu.brand}`,
      cpuCores: cpu.cores,
      cpuSpeed: `${cpu.speed} GHz`,
      cpuTemperature: cpuTemp.main ? `${cpuTemp.main}°C` : "N/A",
      memory: `${(mem.total / 1024 / 1024 / 1024).toFixed(2)} GB`,
      disks: disk.length,
      totalDiskSpace: `${(totalDiskSpace / 1024 / 1024 / 1024).toFixed(2)} GB`,
      graphics: graphics.controllers.length > 0 ? graphics.controllers[0].model : "N/A",
      battery: battery.hasBattery ? `${battery.percent}% (${battery.isCharging ? "Cargando" : "Descargando"})` : "N/A",
    };

    const recommendations = [
      cpuTemp.main && cpuTemp.main > 70
        ? "Limpia los ventiladores y asegúrate de que haya buena ventilación"
        : null,
      diskUsagePercent > 70
        ? "Libera espacio en disco eliminando archivos innecesarios"
        : null,
      "Mantén los drivers actualizados para un rendimiento óptimo",
      "Realiza mantenimiento preventivo periódico del hardware",
      "Monitorea la salud del disco con herramientas SMART",
    ].filter((r): r is string => r !== null);

    return {
      success: true,
      score: Math.max(0, Math.round(score)),
      metrics,
      issues,
      recommendations,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error during hardware diagnosis",
    };
  }
}
