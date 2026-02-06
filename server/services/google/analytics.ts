/**
 * Google Analytics Data API Service (GA4)
 *
 * Integración con Google Analytics 4 para:
 * - Métricas de tráfico
 * - Comportamiento de usuarios
 * - Fuentes de tráfico
 * - Conversiones
 */

export interface AnalyticsConfig {
  accessToken: string;
  propertyId: string; // GA4 property ID (ej: "properties/123456789")
}

export interface AnalyticsData {
  dimensions: Record<string, string>;
  metrics: Record<string, number>;
}

export interface TrafficSource {
  source: string;
  medium: string;
  users: number;
  sessions: number;
  bounceRate: number;
  avgSessionDuration: number;
  conversions: number;
}

export interface PageViewData {
  pagePath: string;
  pageTitle: string;
  views: number;
  uniqueViews: number;
  avgTimeOnPage: number;
  bounceRate: number;
  exitRate: number;
}

export interface UserMetrics {
  totalUsers: number;
  newUsers: number;
  activeUsers: number;
  sessionsPerUser: number;
  avgSessionDuration: number;
  bounceRate: number;
  engagementRate: number;
}

export interface ConversionData {
  eventName: string;
  conversions: number;
  conversionRate: number;
  value: number;
}

const GA_API_BASE = "https://analyticsdata.googleapis.com/v1beta";

export class GoogleAnalyticsService {
  private config: AnalyticsConfig;

  constructor(config: AnalyticsConfig) {
    this.config = config;
  }

  private async request<T>(endpoint: string, body: any): Promise<T> {
    const url = `${GA_API_BASE}/${this.config.propertyId}:${endpoint}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Google Analytics API error: ${error}`);
    }

    return response.json();
  }

  /**
   * Ejecuta un reporte personalizado
   */
  async runReport(options: {
    dimensions: string[];
    metrics: string[];
    dateRange: { startDate: string; endDate: string };
    dimensionFilter?: any;
    orderBys?: any[];
    limit?: number;
  }): Promise<AnalyticsData[]> {
    const requestBody: any = {
      dimensions: options.dimensions.map((d) => ({ name: d })),
      metrics: options.metrics.map((m) => ({ name: m })),
      dateRanges: [options.dateRange],
    };

    if (options.dimensionFilter) {
      requestBody.dimensionFilter = options.dimensionFilter;
    }

    if (options.orderBys) {
      requestBody.orderBys = options.orderBys;
    }

    if (options.limit) {
      requestBody.limit = options.limit;
    }

    const response = await this.request<any>("runReport", requestBody);

    return (response.rows || []).map((row: any) => {
      const dimensions: Record<string, string> = {};
      const metrics: Record<string, number> = {};

      options.dimensions.forEach((dim, i) => {
        dimensions[dim] = row.dimensionValues?.[i]?.value || "";
      });

      options.metrics.forEach((metric, i) => {
        metrics[metric] = parseFloat(row.metricValues?.[i]?.value || "0");
      });

      return { dimensions, metrics };
    });
  }

  /**
   * Obtiene métricas generales de usuarios
   */
  async getUserMetrics(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<UserMetrics> {
    const data = await this.runReport({
      dimensions: [],
      metrics: [
        "totalUsers",
        "newUsers",
        "activeUsers",
        "sessionsPerUser",
        "averageSessionDuration",
        "bounceRate",
        "engagementRate",
      ],
      dateRange,
    });

    const metrics = data[0]?.metrics || {};

    return {
      totalUsers: metrics.totalUsers || 0,
      newUsers: metrics.newUsers || 0,
      activeUsers: metrics.activeUsers || 0,
      sessionsPerUser: metrics.sessionsPerUser || 0,
      avgSessionDuration: metrics.averageSessionDuration || 0,
      bounceRate: metrics.bounceRate || 0,
      engagementRate: metrics.engagementRate || 0,
    };
  }

  /**
   * Obtiene fuentes de tráfico
   */
  async getTrafficSources(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<TrafficSource[]> {
    const data = await this.runReport({
      dimensions: ["sessionSource", "sessionMedium"],
      metrics: [
        "totalUsers",
        "sessions",
        "bounceRate",
        "averageSessionDuration",
        "conversions",
      ],
      dateRange,
      orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }],
      limit: 50,
    });

    return data.map((row) => ({
      source: row.dimensions.sessionSource || "(direct)",
      medium: row.dimensions.sessionMedium || "(none)",
      users: row.metrics.totalUsers || 0,
      sessions: row.metrics.sessions || 0,
      bounceRate: row.metrics.bounceRate || 0,
      avgSessionDuration: row.metrics.averageSessionDuration || 0,
      conversions: row.metrics.conversions || 0,
    }));
  }

  /**
   * Obtiene páginas más visitadas
   */
  async getTopPages(
    dateRange: { startDate: string; endDate: string },
    limit = 20
  ): Promise<PageViewData[]> {
    const data = await this.runReport({
      dimensions: ["pagePath", "pageTitle"],
      metrics: [
        "screenPageViews",
        "userEngagementDuration",
        "bounceRate",
        "exitRate",
      ],
      dateRange,
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit,
    });

    return data.map((row) => ({
      pagePath: row.dimensions.pagePath || "",
      pageTitle: row.dimensions.pageTitle || "",
      views: row.metrics.screenPageViews || 0,
      uniqueViews: row.metrics.screenPageViews || 0, // GA4 no distingue
      avgTimeOnPage: row.metrics.userEngagementDuration || 0,
      bounceRate: row.metrics.bounceRate || 0,
      exitRate: row.metrics.exitRate || 0,
    }));
  }

  /**
   * Obtiene datos de conversiones
   */
  async getConversions(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<ConversionData[]> {
    const data = await this.runReport({
      dimensions: ["eventName"],
      metrics: ["conversions", "totalRevenue"],
      dateRange,
      dimensionFilter: {
        filter: {
          fieldName: "eventName",
          stringFilter: {
            matchType: "CONTAINS",
            value: "conversion",
          },
        },
      },
    });

    // También obtener total de sesiones para calcular tasa
    const sessionsData = await this.runReport({
      dimensions: [],
      metrics: ["sessions"],
      dateRange,
    });

    const totalSessions = sessionsData[0]?.metrics.sessions || 1;

    return data.map((row) => ({
      eventName: row.dimensions.eventName || "",
      conversions: row.metrics.conversions || 0,
      conversionRate: ((row.metrics.conversions || 0) / totalSessions) * 100,
      value: row.metrics.totalRevenue || 0,
    }));
  }

  /**
   * Obtiene datos demográficos de usuarios
   */
  async getUserDemographics(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<{
    byCountry: { country: string; users: number }[];
    byCity: { city: string; users: number }[];
    byDevice: { device: string; users: number }[];
    byBrowser: { browser: string; users: number }[];
  }> {
    const [byCountry, byCity, byDevice, byBrowser] = await Promise.all([
      this.runReport({
        dimensions: ["country"],
        metrics: ["totalUsers"],
        dateRange,
        orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }],
        limit: 20,
      }),
      this.runReport({
        dimensions: ["city"],
        metrics: ["totalUsers"],
        dateRange,
        orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }],
        limit: 20,
      }),
      this.runReport({
        dimensions: ["deviceCategory"],
        metrics: ["totalUsers"],
        dateRange,
      }),
      this.runReport({
        dimensions: ["browser"],
        metrics: ["totalUsers"],
        dateRange,
        orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }],
        limit: 10,
      }),
    ]);

    return {
      byCountry: byCountry.map((r) => ({
        country: r.dimensions.country || "",
        users: r.metrics.totalUsers || 0,
      })),
      byCity: byCity.map((r) => ({
        city: r.dimensions.city || "",
        users: r.metrics.totalUsers || 0,
      })),
      byDevice: byDevice.map((r) => ({
        device: r.dimensions.deviceCategory || "",
        users: r.metrics.totalUsers || 0,
      })),
      byBrowser: byBrowser.map((r) => ({
        browser: r.dimensions.browser || "",
        users: r.metrics.totalUsers || 0,
      })),
    };
  }

  /**
   * Obtiene tendencia de tráfico diario
   */
  async getTrafficTrend(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<
    {
      date: string;
      users: number;
      sessions: number;
      pageViews: number;
      bounceRate: number;
    }[]
  > {
    const data = await this.runReport({
      dimensions: ["date"],
      metrics: ["totalUsers", "sessions", "screenPageViews", "bounceRate"],
      dateRange,
      orderBys: [{ dimension: { dimensionName: "date" }, desc: false }],
    });

    return data.map((row) => ({
      date: this.formatDate(row.dimensions.date),
      users: row.metrics.totalUsers || 0,
      sessions: row.metrics.sessions || 0,
      pageViews: row.metrics.screenPageViews || 0,
      bounceRate: row.metrics.bounceRate || 0,
    }));
  }

  /**
   * Obtiene rendimiento de landing pages
   */
  async getLandingPagePerformance(dateRange: {
    startDate: string;
    endDate: string;
  }): Promise<
    {
      landingPage: string;
      sessions: number;
      users: number;
      bounceRate: number;
      avgSessionDuration: number;
      conversions: number;
    }[]
  > {
    const data = await this.runReport({
      dimensions: ["landingPage"],
      metrics: [
        "sessions",
        "totalUsers",
        "bounceRate",
        "averageSessionDuration",
        "conversions",
      ],
      dateRange,
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 30,
    });

    return data.map((row) => ({
      landingPage: row.dimensions.landingPage || "",
      sessions: row.metrics.sessions || 0,
      users: row.metrics.totalUsers || 0,
      bounceRate: row.metrics.bounceRate || 0,
      avgSessionDuration: row.metrics.averageSessionDuration || 0,
      conversions: row.metrics.conversions || 0,
    }));
  }

  /**
   * Obtiene un dashboard completo del sitio
   */
  async getSiteDashboard(dateRange: { startDate: string; endDate: string }): Promise<{
    userMetrics: UserMetrics;
    trafficSources: TrafficSource[];
    topPages: PageViewData[];
    trend: { date: string; users: number; sessions: number }[];
    demographics: {
      topCountries: { country: string; users: number }[];
      devices: { device: string; percentage: number }[];
    };
  }> {
    const [userMetrics, trafficSources, topPages, trend, demographics] =
      await Promise.all([
        this.getUserMetrics(dateRange),
        this.getTrafficSources(dateRange),
        this.getTopPages(dateRange, 10),
        this.getTrafficTrend(dateRange),
        this.getUserDemographics(dateRange),
      ]);

    // Calcular porcentajes de dispositivos
    const totalDeviceUsers = demographics.byDevice.reduce((sum, d) => sum + d.users, 0);
    const devicePercentages = demographics.byDevice.map((d) => ({
      device: d.device,
      percentage: totalDeviceUsers > 0 ? (d.users / totalDeviceUsers) * 100 : 0,
    }));

    return {
      userMetrics,
      trafficSources: trafficSources.slice(0, 10),
      topPages,
      trend: trend.map((t) => ({ date: t.date, users: t.users, sessions: t.sessions })),
      demographics: {
        topCountries: demographics.byCountry.slice(0, 5),
        devices: devicePercentages,
      },
    };
  }

  private formatDate(dateStr: string): string {
    // Convierte YYYYMMDD a YYYY-MM-DD
    if (dateStr.length === 8) {
      return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
    }
    return dateStr;
  }
}
