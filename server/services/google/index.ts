/**
 * Google APIs Integration
 *
 * Módulo centralizado para integraciones con Google:
 * - Google Ads API
 * - Google Search Console API
 * - Google Trends API
 * - Google Analytics API
 */

export { GoogleAdsService, type GoogleAdsConfig, type CampaignData } from "./ads";
export {
  SearchConsoleService,
  type SearchConsoleConfig,
  type SearchAnalyticsData,
} from "./searchConsole";
export { GoogleTrendsService, type TrendData, type TrendComparison } from "./trends";
export { GoogleAnalyticsService, type AnalyticsData, type TrafficSource } from "./analytics";
export { GoogleAuthService, type GoogleCredentials, type TokenData } from "./auth";
