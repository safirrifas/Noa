/**
 * Google Trends API Service
 *
 * Wrapper mejorado para google-trends-api con:
 * - Análisis de tendencias
 * - Comparación de términos
 * - Tendencias por región
 * - Consultas relacionadas
 */

export interface TrendData {
  keyword: string;
  timelineData: { date: string; value: number }[];
  averageInterest: number;
  peakInterest: { date: string; value: number };
  trend: "rising" | "declining" | "stable";
  trendPercentage: number;
}

export interface TrendComparison {
  keywords: string[];
  timelineData: {
    date: string;
    values: Record<string, number>;
  }[];
  winner: string;
  summary: {
    keyword: string;
    averageInterest: number;
    peakInterest: number;
    trend: "rising" | "declining" | "stable";
  }[];
}

export interface RegionalInterest {
  keyword: string;
  regions: {
    geoCode: string;
    geoName: string;
    value: number;
    maxValueIndex: number;
  }[];
}

export interface RelatedQuery {
  query: string;
  value: number;
  type: "top" | "rising";
  formattedValue: string;
}

export interface TrendingSearch {
  title: string;
  formattedTraffic: string;
  relatedQueries: string[];
  articles: { title: string; url: string; source: string }[];
}

export class GoogleTrendsService {
  private googleTrends: any = null;

  private async getTrendsApi() {
    if (!this.googleTrends) {
      this.googleTrends = await import("google-trends-api");
    }
    return this.googleTrends;
  }

  /**
   * Obtiene el interés a lo largo del tiempo para una keyword
   */
  async getInterestOverTime(
    keyword: string,
    options?: {
      startTime?: Date;
      endTime?: Date;
      geo?: string;
      category?: number;
    }
  ): Promise<TrendData> {
    const trends = await this.getTrendsApi();

    const result = await trends.interestOverTime({
      keyword,
      startTime: options?.startTime || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      endTime: options?.endTime || new Date(),
      geo: options?.geo || "",
      category: options?.category || 0,
    });

    const data = JSON.parse(result);
    const timelineData = data.default?.timelineData || [];

    const values = timelineData.map((t: any) => ({
      date: t.formattedTime || t.formattedAxisTime,
      value: t.value?.[0] || 0,
    }));

    // Calcular métricas
    const numericValues = values.map((v: any) => v.value);
    const averageInterest =
      numericValues.length > 0
        ? numericValues.reduce((a: number, b: number) => a + b, 0) / numericValues.length
        : 0;

    const peakIndex = numericValues.indexOf(Math.max(...numericValues));
    const peakInterest = values[peakIndex] || { date: "", value: 0 };

    // Calcular tendencia (comparar primera y última mitad)
    const midPoint = Math.floor(numericValues.length / 2);
    const firstHalf = numericValues.slice(0, midPoint);
    const secondHalf = numericValues.slice(midPoint);

    const firstAvg = firstHalf.reduce((a: number, b: number) => a + b, 0) / firstHalf.length || 0;
    const secondAvg = secondHalf.reduce((a: number, b: number) => a + b, 0) / secondHalf.length || 0;

    const trendPercentage = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;
    const trend =
      trendPercentage > 10 ? "rising" : trendPercentage < -10 ? "declining" : "stable";

    return {
      keyword,
      timelineData: values,
      averageInterest: Math.round(averageInterest),
      peakInterest,
      trend,
      trendPercentage: Math.round(trendPercentage),
    };
  }

  /**
   * Compara múltiples keywords
   */
  async compareKeywords(
    keywords: string[],
    options?: {
      startTime?: Date;
      endTime?: Date;
      geo?: string;
    }
  ): Promise<TrendComparison> {
    const trends = await this.getTrendsApi();

    const result = await trends.interestOverTime({
      keyword: keywords,
      startTime: options?.startTime || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      endTime: options?.endTime || new Date(),
      geo: options?.geo || "",
    });

    const data = JSON.parse(result);
    const timelineData = (data.default?.timelineData || []).map((t: any) => {
      const values: Record<string, number> = {};
      keywords.forEach((kw, index) => {
        values[kw] = t.value?.[index] || 0;
      });
      return {
        date: t.formattedTime || t.formattedAxisTime,
        values,
      };
    });

    // Calcular resumen por keyword
    const summary = keywords.map((keyword, index) => {
      const values = timelineData.map((t: any) => t.values[keyword]);
      const avg = values.reduce((a: number, b: number) => a + b, 0) / values.length;
      const peak = Math.max(...values);

      const midPoint = Math.floor(values.length / 2);
      const firstAvg = values.slice(0, midPoint).reduce((a: number, b: number) => a + b, 0) / midPoint;
      const secondAvg =
        values.slice(midPoint).reduce((a: number, b: number) => a + b, 0) / (values.length - midPoint);
      const trendPct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

      return {
        keyword,
        averageInterest: Math.round(avg),
        peakInterest: peak,
        trend: (trendPct > 10 ? "rising" : trendPct < -10 ? "declining" : "stable") as
          | "rising"
          | "declining"
          | "stable",
      };
    });

    // Determinar ganador
    const winner = summary.reduce((best, curr) =>
      curr.averageInterest > best.averageInterest ? curr : best
    ).keyword;

    return { keywords, timelineData, winner, summary };
  }

  /**
   * Obtiene interés por región
   */
  async getInterestByRegion(
    keyword: string,
    options?: {
      startTime?: Date;
      endTime?: Date;
      geo?: string;
      resolution?: "COUNTRY" | "REGION" | "CITY" | "DMA";
    }
  ): Promise<RegionalInterest> {
    const trends = await this.getTrendsApi();

    const result = await trends.interestByRegion({
      keyword,
      startTime: options?.startTime || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      endTime: options?.endTime || new Date(),
      geo: options?.geo || "",
      resolution: options?.resolution || "COUNTRY",
    });

    const data = JSON.parse(result);
    const geoMapData = data.default?.geoMapData || [];

    return {
      keyword,
      regions: geoMapData.map((r: any) => ({
        geoCode: r.geoCode,
        geoName: r.geoName,
        value: r.value?.[0] || 0,
        maxValueIndex: r.maxValueIndex || 0,
      })),
    };
  }

  /**
   * Obtiene consultas relacionadas
   */
  async getRelatedQueries(
    keyword: string,
    options?: {
      startTime?: Date;
      endTime?: Date;
      geo?: string;
      category?: number;
    }
  ): Promise<{ top: RelatedQuery[]; rising: RelatedQuery[] }> {
    const trends = await this.getTrendsApi();

    const result = await trends.relatedQueries({
      keyword,
      startTime: options?.startTime || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      endTime: options?.endTime || new Date(),
      geo: options?.geo || "",
      category: options?.category || 0,
    });

    const data = JSON.parse(result);
    const rankedList = data.default?.rankedList || [];

    const top: RelatedQuery[] = (rankedList[0]?.rankedKeyword || []).map((r: any) => ({
      query: r.query,
      value: r.value,
      type: "top" as const,
      formattedValue: r.formattedValue,
    }));

    const rising: RelatedQuery[] = (rankedList[1]?.rankedKeyword || []).map((r: any) => ({
      query: r.query,
      value: r.value,
      type: "rising" as const,
      formattedValue: r.formattedValue,
    }));

    return { top, rising };
  }

  /**
   * Obtiene temas relacionados
   */
  async getRelatedTopics(
    keyword: string,
    options?: {
      startTime?: Date;
      endTime?: Date;
      geo?: string;
    }
  ): Promise<{ top: any[]; rising: any[] }> {
    const trends = await this.getTrendsApi();

    const result = await trends.relatedTopics({
      keyword,
      startTime: options?.startTime || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      endTime: options?.endTime || new Date(),
      geo: options?.geo || "",
    });

    const data = JSON.parse(result);
    const rankedList = data.default?.rankedList || [];

    return {
      top: rankedList[0]?.rankedKeyword || [],
      rising: rankedList[1]?.rankedKeyword || [],
    };
  }

  /**
   * Obtiene búsquedas en tendencia del día
   */
  async getDailyTrends(geo = "US"): Promise<TrendingSearch[]> {
    const trends = await this.getTrendsApi();

    const result = await trends.dailyTrends({ geo });
    const data = JSON.parse(result);

    const trendingSearches =
      data.default?.trendingSearchesDays?.[0]?.trendingSearches || [];

    return trendingSearches.map((t: any) => ({
      title: t.title?.query || "",
      formattedTraffic: t.formattedTraffic || "",
      relatedQueries: t.relatedQueries?.map((q: any) => q.query) || [],
      articles:
        t.articles?.map((a: any) => ({
          title: a.title,
          url: a.url,
          source: a.source,
        })) || [],
    }));
  }

  /**
   * Obtiene búsquedas en tendencia en tiempo real
   */
  async getRealTimeTrends(
    geo = "US",
    category = "all"
  ): Promise<{ title: string; entityNames: string[]; articles: any[] }[]> {
    const trends = await this.getTrendsApi();

    const result = await trends.realTimeTrends({
      geo,
      category,
    });

    const data = JSON.parse(result);
    const stories = data.storySummaries?.trendingStories || [];

    return stories.map((s: any) => ({
      title: s.title,
      entityNames: s.entityNames || [],
      articles:
        s.articles?.map((a: any) => ({
          title: a.articleTitle,
          url: a.url,
          source: a.source,
          time: a.time,
        })) || [],
    }));
  }

  /**
   * Análisis completo de una keyword
   */
  async analyzeKeyword(
    keyword: string,
    options?: {
      geo?: string;
      months?: number;
    }
  ): Promise<{
    trend: TrendData;
    regions: RegionalInterest;
    relatedQueries: { top: RelatedQuery[]; rising: RelatedQuery[] };
    seasonality: { month: string; avgInterest: number }[];
    recommendation: string;
  }> {
    const startTime = new Date();
    startTime.setMonth(startTime.getMonth() - (options?.months || 12));

    const [trend, regions, relatedQueries] = await Promise.all([
      this.getInterestOverTime(keyword, { startTime, geo: options?.geo }),
      this.getInterestByRegion(keyword, { startTime, geo: options?.geo }),
      this.getRelatedQueries(keyword, { startTime, geo: options?.geo }),
    ]);

    // Calcular estacionalidad
    const monthlyData: Record<string, number[]> = {};
    for (const point of trend.timelineData) {
      const month = point.date.split(" ")[0]; // Extraer mes
      if (!monthlyData[month]) monthlyData[month] = [];
      monthlyData[month].push(point.value);
    }

    const seasonality = Object.entries(monthlyData).map(([month, values]) => ({
      month,
      avgInterest: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
    }));

    // Generar recomendación
    let recommendation: string;
    if (trend.trend === "rising" && trend.trendPercentage > 20) {
      recommendation = `"${keyword}" está en fuerte crecimiento (+${trend.trendPercentage}%). Excelente momento para crear contenido.`;
    } else if (trend.trend === "declining" && trend.trendPercentage < -20) {
      recommendation = `"${keyword}" muestra declive (${trend.trendPercentage}%). Considera keywords relacionadas en crecimiento.`;
    } else {
      recommendation = `"${keyword}" tiene interés estable. Buen candidato para contenido evergreen.`;
    }

    return {
      trend,
      regions,
      relatedQueries,
      seasonality,
      recommendation,
    };
  }
}
