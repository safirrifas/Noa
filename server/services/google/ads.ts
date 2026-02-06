/**
 * Google Ads API Service
 *
 * Integración con Google Ads API v17 para:
 * - Gestión de campañas
 * - Análisis de keywords
 * - Métricas de rendimiento
 * - Sugerencias de optimización
 */

import type { TokenData } from "./auth";

export interface GoogleAdsConfig {
  developerToken: string;
  customerId: string;
  loginCustomerId?: string;
  accessToken: string;
}

export interface CampaignData {
  id: string;
  name: string;
  status: "ENABLED" | "PAUSED" | "REMOVED";
  budget: number;
  budgetType: "DAILY" | "TOTAL";
  startDate?: string;
  endDate?: string;
  targetCpa?: number;
  targetRoas?: number;
  biddingStrategy: string;
  metrics?: CampaignMetrics;
}

export interface CampaignMetrics {
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  avgCpc: number;
  avgCpm: number;
  costPerConversion: number;
  conversionRate: number;
}

export interface KeywordData {
  id: string;
  text: string;
  matchType: "EXACT" | "PHRASE" | "BROAD";
  status: "ENABLED" | "PAUSED" | "REMOVED";
  qualityScore?: number;
  expectedCtr?: string;
  landingPageExperience?: string;
  adRelevance?: string;
  metrics?: KeywordMetrics;
}

export interface KeywordMetrics {
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  avgPosition: number;
  ctr: number;
  avgCpc: number;
}

export interface KeywordIdea {
  text: string;
  avgMonthlySearches: number;
  competition: "LOW" | "MEDIUM" | "HIGH";
  competitionIndex: number;
  lowTopOfPageBid: number;
  highTopOfPageBid: number;
  avgCpc: number;
}

export interface AdGroupData {
  id: string;
  name: string;
  campaignId: string;
  status: "ENABLED" | "PAUSED" | "REMOVED";
  cpcBid?: number;
  metrics?: CampaignMetrics;
}

const GOOGLE_ADS_API_VERSION = "v17";
const GOOGLE_ADS_API_BASE = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}`;

export class GoogleAdsService {
  private config: GoogleAdsConfig;

  constructor(config: GoogleAdsConfig) {
    this.config = config;
  }

  private async request<T>(
    endpoint: string,
    method: "GET" | "POST" = "GET",
    body?: any
  ): Promise<T> {
    const url = `${GOOGLE_ADS_API_BASE}/${endpoint}`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.config.accessToken}`,
      "developer-token": this.config.developerToken,
      "Content-Type": "application/json",
    };

    if (this.config.loginCustomerId) {
      headers["login-customer-id"] = this.config.loginCustomerId;
    }

    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Google Ads API error: ${error}`);
    }

    return response.json();
  }

  /**
   * Ejecuta una consulta GAQL (Google Ads Query Language)
   */
  async query(gaql: string): Promise<any[]> {
    const response = await this.request<{ results: any[] }>(
      `customers/${this.config.customerId}/googleAds:search`,
      "POST",
      { query: gaql }
    );

    return response.results || [];
  }

  /**
   * Obtiene todas las campañas
   */
  async getCampaigns(
    includeMetrics = true,
    dateRange?: { start: string; end: string }
  ): Promise<CampaignData[]> {
    let query = `
      SELECT
        campaign.id,
        campaign.name,
        campaign.status,
        campaign.campaign_budget,
        campaign.start_date,
        campaign.end_date,
        campaign.bidding_strategy_type
        ${includeMetrics ? `,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions,
        metrics.conversions_value,
        metrics.ctr,
        metrics.average_cpc,
        metrics.average_cpm,
        metrics.cost_per_conversion,
        metrics.conversions_from_interactions_rate` : ""}
      FROM campaign
      WHERE campaign.status != 'REMOVED'
    `;

    if (dateRange) {
      query += ` AND segments.date BETWEEN '${dateRange.start}' AND '${dateRange.end}'`;
    }

    const results = await this.query(query);

    return results.map((r) => ({
      id: r.campaign.id,
      name: r.campaign.name,
      status: r.campaign.status,
      budget: r.campaign.campaignBudget?.amountMicros / 1000000 || 0,
      budgetType: "DAILY",
      startDate: r.campaign.startDate,
      endDate: r.campaign.endDate,
      biddingStrategy: r.campaign.biddingStrategyType,
      metrics: includeMetrics
        ? {
            impressions: r.metrics?.impressions || 0,
            clicks: r.metrics?.clicks || 0,
            cost: (r.metrics?.costMicros || 0) / 1000000,
            conversions: r.metrics?.conversions || 0,
            conversionValue: r.metrics?.conversionsValue || 0,
            ctr: r.metrics?.ctr || 0,
            avgCpc: (r.metrics?.averageCpc || 0) / 1000000,
            avgCpm: (r.metrics?.averageCpm || 0) / 1000000,
            costPerConversion: (r.metrics?.costPerConversion || 0) / 1000000,
            conversionRate: r.metrics?.conversionsFromInteractionsRate || 0,
          }
        : undefined,
    }));
  }

  /**
   * Obtiene los grupos de anuncios de una campaña
   */
  async getAdGroups(campaignId: string): Promise<AdGroupData[]> {
    const query = `
      SELECT
        ad_group.id,
        ad_group.name,
        ad_group.campaign,
        ad_group.status,
        ad_group.cpc_bid_micros,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions
      FROM ad_group
      WHERE ad_group.campaign = 'customers/${this.config.customerId}/campaigns/${campaignId}'
        AND ad_group.status != 'REMOVED'
    `;

    const results = await this.query(query);

    return results.map((r) => ({
      id: r.adGroup.id,
      name: r.adGroup.name,
      campaignId,
      status: r.adGroup.status,
      cpcBid: r.adGroup.cpcBidMicros ? r.adGroup.cpcBidMicros / 1000000 : undefined,
      metrics: {
        impressions: r.metrics?.impressions || 0,
        clicks: r.metrics?.clicks || 0,
        cost: (r.metrics?.costMicros || 0) / 1000000,
        conversions: r.metrics?.conversions || 0,
        conversionValue: 0,
        ctr: 0,
        avgCpc: 0,
        avgCpm: 0,
        costPerConversion: 0,
        conversionRate: 0,
      },
    }));
  }

  /**
   * Obtiene las keywords de una campaña o grupo de anuncios
   */
  async getKeywords(options?: {
    campaignId?: string;
    adGroupId?: string;
    includeMetrics?: boolean;
  }): Promise<KeywordData[]> {
    let query = `
      SELECT
        ad_group_criterion.criterion_id,
        ad_group_criterion.keyword.text,
        ad_group_criterion.keyword.match_type,
        ad_group_criterion.status,
        ad_group_criterion.quality_info.quality_score,
        ad_group_criterion.quality_info.creative_quality_score,
        ad_group_criterion.quality_info.post_click_quality_score,
        ad_group_criterion.quality_info.search_predicted_ctr
        ${options?.includeMetrics ? `,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions,
        metrics.average_position` : ""}
      FROM ad_group_criterion
      WHERE ad_group_criterion.type = 'KEYWORD'
        AND ad_group_criterion.status != 'REMOVED'
    `;

    if (options?.campaignId) {
      query += ` AND campaign.id = ${options.campaignId}`;
    }
    if (options?.adGroupId) {
      query += ` AND ad_group.id = ${options.adGroupId}`;
    }

    const results = await this.query(query);

    return results.map((r) => ({
      id: r.adGroupCriterion.criterionId,
      text: r.adGroupCriterion.keyword.text,
      matchType: r.adGroupCriterion.keyword.matchType,
      status: r.adGroupCriterion.status,
      qualityScore: r.adGroupCriterion.qualityInfo?.qualityScore,
      expectedCtr: r.adGroupCriterion.qualityInfo?.searchPredictedCtr,
      landingPageExperience: r.adGroupCriterion.qualityInfo?.postClickQualityScore,
      adRelevance: r.adGroupCriterion.qualityInfo?.creativeQualityScore,
      metrics: options?.includeMetrics
        ? {
            impressions: r.metrics?.impressions || 0,
            clicks: r.metrics?.clicks || 0,
            cost: (r.metrics?.costMicros || 0) / 1000000,
            conversions: r.metrics?.conversions || 0,
            avgPosition: r.metrics?.averagePosition || 0,
            ctr: 0,
            avgCpc: 0,
          }
        : undefined,
    }));
  }

  /**
   * Obtiene ideas de keywords usando el Keyword Planner
   */
  async getKeywordIdeas(options: {
    seedKeywords?: string[];
    seedUrl?: string;
    language?: string;
    location?: string;
  }): Promise<KeywordIdea[]> {
    const keywordPlannerConfig: any = {
      keywordPlanNetwork: "GOOGLE_SEARCH",
      language: options.language || "languageConstants/1000", // English
      geoTargetConstants: [options.location || "geoTargetConstants/2840"], // US
    };

    if (options.seedKeywords) {
      keywordPlannerConfig.keywordSeed = { keywords: options.seedKeywords };
    }
    if (options.seedUrl) {
      keywordPlannerConfig.urlSeed = { url: options.seedUrl };
    }

    const response = await this.request<{ results: any[] }>(
      `customers/${this.config.customerId}:generateKeywordIdeas`,
      "POST",
      keywordPlannerConfig
    );

    return (response.results || []).map((r) => ({
      text: r.text,
      avgMonthlySearches: r.keywordIdeaMetrics?.avgMonthlySearches || 0,
      competition: r.keywordIdeaMetrics?.competition || "LOW",
      competitionIndex: r.keywordIdeaMetrics?.competitionIndex || 0,
      lowTopOfPageBid: (r.keywordIdeaMetrics?.lowTopOfPageBidMicros || 0) / 1000000,
      highTopOfPageBid: (r.keywordIdeaMetrics?.highTopOfPageBidMicros || 0) / 1000000,
      avgCpc:
        ((r.keywordIdeaMetrics?.lowTopOfPageBidMicros || 0) +
          (r.keywordIdeaMetrics?.highTopOfPageBidMicros || 0)) /
        2 /
        1000000,
    }));
  }

  /**
   * Obtiene recomendaciones de optimización
   */
  async getRecommendations(): Promise<
    {
      type: string;
      impact: string;
      description: string;
      campaignId?: string;
    }[]
  > {
    const query = `
      SELECT
        recommendation.type,
        recommendation.impact,
        recommendation.campaign_budget_recommendation,
        recommendation.keyword_recommendation,
        recommendation.text_ad_recommendation
      FROM recommendation
      WHERE recommendation.type IN (
        'CAMPAIGN_BUDGET',
        'KEYWORD',
        'TEXT_AD',
        'TARGET_CPA_OPT_IN',
        'MAXIMIZE_CONVERSIONS_OPT_IN'
      )
    `;

    const results = await this.query(query);

    return results.map((r) => ({
      type: r.recommendation.type,
      impact: r.recommendation.impact,
      description: this.formatRecommendation(r.recommendation),
      campaignId: r.recommendation.campaignBudgetRecommendation?.campaign,
    }));
  }

  private formatRecommendation(rec: any): string {
    switch (rec.type) {
      case "CAMPAIGN_BUDGET":
        return `Aumentar presupuesto de campaña a ${rec.campaignBudgetRecommendation?.recommendedBudgetAmountMicros / 1000000}`;
      case "KEYWORD":
        return `Agregar keyword: "${rec.keywordRecommendation?.keyword?.text}"`;
      case "TEXT_AD":
        return "Crear nuevo anuncio de texto con mejor rendimiento";
      default:
        return `Recomendación de tipo: ${rec.type}`;
    }
  }

  /**
   * Obtiene el resumen de rendimiento de la cuenta
   */
  async getAccountPerformance(dateRange: {
    start: string;
    end: string;
  }): Promise<{
    totalSpend: number;
    totalClicks: number;
    totalImpressions: number;
    totalConversions: number;
    avgCtr: number;
    avgCpc: number;
    roas: number;
  }> {
    const query = `
      SELECT
        metrics.cost_micros,
        metrics.clicks,
        metrics.impressions,
        metrics.conversions,
        metrics.conversions_value,
        metrics.ctr,
        metrics.average_cpc
      FROM customer
      WHERE segments.date BETWEEN '${dateRange.start}' AND '${dateRange.end}'
    `;

    const results = await this.query(query);

    const totals = results.reduce(
      (acc, r) => ({
        cost: acc.cost + (r.metrics?.costMicros || 0),
        clicks: acc.clicks + (r.metrics?.clicks || 0),
        impressions: acc.impressions + (r.metrics?.impressions || 0),
        conversions: acc.conversions + (r.metrics?.conversions || 0),
        conversionValue: acc.conversionValue + (r.metrics?.conversionsValue || 0),
      }),
      { cost: 0, clicks: 0, impressions: 0, conversions: 0, conversionValue: 0 }
    );

    return {
      totalSpend: totals.cost / 1000000,
      totalClicks: totals.clicks,
      totalImpressions: totals.impressions,
      totalConversions: totals.conversions,
      avgCtr: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0,
      avgCpc: totals.clicks > 0 ? totals.cost / 1000000 / totals.clicks : 0,
      roas: totals.cost > 0 ? totals.conversionValue / (totals.cost / 1000000) : 0,
    };
  }
}
