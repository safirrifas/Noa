/**
 * Google Search Console API Service
 *
 * Integración con Search Console API para:
 * - Análisis de búsqueda (queries, páginas, países, dispositivos)
 * - Inspección de URLs
 * - Sitemaps
 * - Problemas de cobertura
 */

export interface SearchConsoleConfig {
  accessToken: string;
  siteUrl: string; // URL del sitio (ej: "https://example.com/" o "sc-domain:example.com")
}

export interface SearchAnalyticsData {
  query: string;
  page?: string;
  country?: string;
  device?: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface PageInspectionResult {
  url: string;
  indexingState: string;
  coverageState: string;
  robotsTxtState: string;
  indexingAllowed: boolean;
  pageErrors: string[];
  richResultsTypes: string[];
  mobileFriendly: boolean;
  lastCrawlTime?: string;
}

export interface SitemapData {
  path: string;
  lastSubmitted: string;
  lastDownloaded?: string;
  isPending: boolean;
  isSitemapsIndex: boolean;
  type: string;
  warnings: number;
  errors: number;
}

export interface CoverageIssue {
  type: string;
  severity: "error" | "warning" | "notice";
  description: string;
  affectedUrls: number;
  exampleUrls: string[];
}

const SEARCH_CONSOLE_API_BASE = "https://searchconsole.googleapis.com/v1";

export class SearchConsoleService {
  private config: SearchConsoleConfig;

  constructor(config: SearchConsoleConfig) {
    this.config = config;
  }

  private async request<T>(
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    body?: any
  ): Promise<T> {
    const url = `${SEARCH_CONSOLE_API_BASE}/${endpoint}`;

    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Search Console API error: ${error}`);
    }

    return response.json();
  }

  /**
   * Obtiene datos de Search Analytics (consultas de búsqueda)
   */
  async getSearchAnalytics(options: {
    startDate: string; // YYYY-MM-DD
    endDate: string;
    dimensions?: ("query" | "page" | "country" | "device" | "date")[];
    rowLimit?: number;
    startRow?: number;
    filters?: {
      dimension: string;
      operator: "equals" | "contains" | "notContains";
      expression: string;
    }[];
    aggregationType?: "auto" | "byPage" | "byProperty";
  }): Promise<SearchAnalyticsData[]> {
    const requestBody: any = {
      startDate: options.startDate,
      endDate: options.endDate,
      dimensions: options.dimensions || ["query"],
      rowLimit: options.rowLimit || 1000,
      startRow: options.startRow || 0,
      aggregationType: options.aggregationType || "auto",
    };

    if (options.filters && options.filters.length > 0) {
      requestBody.dimensionFilterGroups = [
        {
          filters: options.filters.map((f) => ({
            dimension: f.dimension.toUpperCase(),
            operator: f.operator,
            expression: f.expression,
          })),
        },
      ];
    }

    const response = await this.request<{ rows?: any[] }>(
      `sites/${encodeURIComponent(this.config.siteUrl)}/searchAnalytics/query`,
      "POST",
      requestBody
    );

    return (response.rows || []).map((row) => {
      const result: SearchAnalyticsData = {
        query: "",
        clicks: row.clicks || 0,
        impressions: row.impressions || 0,
        ctr: row.ctr || 0,
        position: row.position || 0,
      };

      // Mapear dimensiones a campos
      const dims = options.dimensions || ["query"];
      dims.forEach((dim, index) => {
        const value = row.keys?.[index] || "";
        switch (dim) {
          case "query":
            result.query = value;
            break;
          case "page":
            result.page = value;
            break;
          case "country":
            result.country = value;
            break;
          case "device":
            result.device = value;
            break;
        }
      });

      return result;
    });
  }

  /**
   * Obtiene las principales consultas de búsqueda
   */
  async getTopQueries(
    startDate: string,
    endDate: string,
    limit = 100
  ): Promise<SearchAnalyticsData[]> {
    return this.getSearchAnalytics({
      startDate,
      endDate,
      dimensions: ["query"],
      rowLimit: limit,
    });
  }

  /**
   * Obtiene las principales páginas por tráfico
   */
  async getTopPages(
    startDate: string,
    endDate: string,
    limit = 100
  ): Promise<SearchAnalyticsData[]> {
    return this.getSearchAnalytics({
      startDate,
      endDate,
      dimensions: ["page"],
      rowLimit: limit,
    });
  }

  /**
   * Obtiene métricas por país
   */
  async getPerformanceByCountry(
    startDate: string,
    endDate: string
  ): Promise<SearchAnalyticsData[]> {
    return this.getSearchAnalytics({
      startDate,
      endDate,
      dimensions: ["country"],
      rowLimit: 50,
    });
  }

  /**
   * Obtiene métricas por dispositivo
   */
  async getPerformanceByDevice(
    startDate: string,
    endDate: string
  ): Promise<SearchAnalyticsData[]> {
    return this.getSearchAnalytics({
      startDate,
      endDate,
      dimensions: ["device"],
    });
  }

  /**
   * Obtiene tendencia de clics e impresiones por día
   */
  async getPerformanceTrend(
    startDate: string,
    endDate: string
  ): Promise<{ date: string; clicks: number; impressions: number; ctr: number; position: number }[]> {
    const data = await this.getSearchAnalytics({
      startDate,
      endDate,
      dimensions: ["date"],
      rowLimit: 365,
    });

    return data.map((d) => ({
      date: d.query, // En este caso "query" contiene la fecha
      clicks: d.clicks,
      impressions: d.impressions,
      ctr: d.ctr,
      position: d.position,
    }));
  }

  /**
   * Inspecciona una URL específica
   */
  async inspectUrl(url: string): Promise<PageInspectionResult> {
    const response = await this.request<any>(
      "urlInspection/index:inspect",
      "POST",
      {
        inspectionUrl: url,
        siteUrl: this.config.siteUrl,
      }
    );

    const result = response.inspectionResult || {};
    const indexStatus = result.indexStatusResult || {};
    const mobileUsability = result.mobileUsabilityResult || {};
    const richResults = result.richResultsResult || {};

    return {
      url,
      indexingState: indexStatus.coverageState || "UNKNOWN",
      coverageState: indexStatus.coverageState || "UNKNOWN",
      robotsTxtState: indexStatus.robotsTxtState || "UNKNOWN",
      indexingAllowed: indexStatus.indexingState === "INDEXING_ALLOWED",
      pageErrors: indexStatus.pageFetchState === "SUCCESSFUL" ? [] : [indexStatus.pageFetchState],
      richResultsTypes: richResults.detectedItems?.map((i: any) => i.richResultType) || [],
      mobileFriendly: mobileUsability.verdict === "PASS",
      lastCrawlTime: indexStatus.lastCrawlTime,
    };
  }

  /**
   * Obtiene la lista de sitemaps
   */
  async getSitemaps(): Promise<SitemapData[]> {
    const response = await this.request<{ sitemap?: any[] }>(
      `sites/${encodeURIComponent(this.config.siteUrl)}/sitemaps`
    );

    return (response.sitemap || []).map((s) => ({
      path: s.path,
      lastSubmitted: s.lastSubmitted,
      lastDownloaded: s.lastDownloaded,
      isPending: s.isPending || false,
      isSitemapsIndex: s.isSitemapsIndex || false,
      type: s.type || "sitemap",
      warnings: s.warnings || 0,
      errors: s.errors || 0,
    }));
  }

  /**
   * Envía un sitemap para indexación
   */
  async submitSitemap(sitemapUrl: string): Promise<void> {
    await this.request(
      `sites/${encodeURIComponent(this.config.siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`,
      "PUT"
    );
  }

  /**
   * Elimina un sitemap
   */
  async deleteSitemap(sitemapUrl: string): Promise<void> {
    await this.request(
      `sites/${encodeURIComponent(this.config.siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`,
"DELETE"
    );
  }

  /**
   * Obtiene la lista de sitios verificados
   */
  async getSites(): Promise<{ siteUrl: string; permissionLevel: string }[]> {
    const response = await this.request<{ siteEntry?: any[] }>("sites");

    return (response.siteEntry || []).map((s) => ({
      siteUrl: s.siteUrl,
      permissionLevel: s.permissionLevel,
    }));
  }

  /**
   * Obtiene un resumen de rendimiento del sitio
   */
  async getSiteOverview(dateRange: { start: string; end: string }): Promise<{
    totalClicks: number;
    totalImpressions: number;
    avgCtr: number;
    avgPosition: number;
    topQueries: { query: string; clicks: number }[];
    topPages: { page: string; clicks: number }[];
    deviceBreakdown: { device: string; clicks: number; percentage: number }[];
    trend: { date: string; clicks: number; impressions: number }[];
  }> {
    // Obtener datos en paralelo
    const [queriesData, pagesData, deviceData, trendData] = await Promise.all([
      this.getTopQueries(dateRange.start, dateRange.end, 10),
      this.getTopPages(dateRange.start, dateRange.end, 10),
      this.getPerformanceByDevice(dateRange.start, dateRange.end),
      this.getPerformanceTrend(dateRange.start, dateRange.end),
    ]);

    // Calcular totales
    const totalClicks = trendData.reduce((sum, d) => sum + d.clicks, 0);
    const totalImpressions = trendData.reduce((sum, d) => sum + d.impressions, 0);
    const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const avgPosition =
      trendData.length > 0
        ? trendData.reduce((sum, d) => sum + d.position, 0) / trendData.length
        : 0;

    // Device breakdown con porcentajes
    const totalDeviceClicks = deviceData.reduce((sum, d) => sum + d.clicks, 0);
    const deviceBreakdown = deviceData.map((d) => ({
      device: d.device || "unknown",
      clicks: d.clicks,
      percentage: totalDeviceClicks > 0 ? (d.clicks / totalDeviceClicks) * 100 : 0,
    }));

    return {
      totalClicks,
      totalImpressions,
      avgCtr,
      avgPosition,
      topQueries: queriesData.slice(0, 10).map((q) => ({ query: q.query, clicks: q.clicks })),
      topPages: pagesData.slice(0, 10).map((p) => ({ page: p.page || "", clicks: p.clicks })),
      deviceBreakdown,
      trend: trendData,
    };
  }

  /**
   * Busca oportunidades de mejora
   */
  async findOpportunities(dateRange: { start: string; end: string }): Promise<{
    lowHangingFruit: SearchAnalyticsData[]; // Posiciones 4-20 con muchas impresiones
    improvingQueries: SearchAnalyticsData[]; // Queries subiendo en ranking
    decliningQueries: SearchAnalyticsData[]; // Queries bajando
  }> {
    const queries = await this.getSearchAnalytics({
      startDate: dateRange.start,
      endDate: dateRange.end,
      dimensions: ["query"],
      rowLimit: 500,
    });

    // Low hanging fruit: posiciones 4-20 con más de 100 impresiones
    const lowHangingFruit = queries
      .filter((q) => q.position >= 4 && q.position <= 20 && q.impressions >= 100)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 20);

    // Para mejorar/empeorar necesitaríamos comparar con período anterior
    // Por ahora retornamos basado en CTR vs posición esperada
    const improvingQueries = queries
      .filter((q) => q.ctr > this.expectedCtr(q.position) * 1.5)
      .slice(0, 10);

    const decliningQueries = queries
      .filter((q) => q.ctr < this.expectedCtr(q.position) * 0.5 && q.impressions > 50)
      .slice(0, 10);

    return { lowHangingFruit, improvingQueries, decliningQueries };
  }

  private expectedCtr(position: number): number {
    // CTR esperado aproximado por posición
    const ctrByPosition: Record<number, number> = {
      1: 0.3,
      2: 0.15,
      3: 0.1,
      4: 0.07,
      5: 0.05,
      6: 0.04,
      7: 0.03,
      8: 0.03,
      9: 0.02,
      10: 0.02,
    };
    return ctrByPosition[Math.round(position)] || 0.01;
  }
}
