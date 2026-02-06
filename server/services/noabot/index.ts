/**
 * NoaBot - Sistema de Web Scraping Inteligente
 *
 * Características:
 * - Crawling inteligente de sitios completos
 * - Extracción de datos estructurados con IA
 * - Monitoreo de cambios en tiempo real
 * - Análisis de contenido y estructura
 * - Exportación en múltiples formatos
 */

export { NoaBotEngine, type NoaBotConfig, type CrawlResult } from "./engine";
export { DataExtractor, type ExtractionSchema, type ExtractedData } from "./extractor";
export { SiteMonitor, type MonitorConfig, type ChangeAlert } from "./monitor";
export { ContentAnalyzer, type AnalysisResult } from "./analyzer";
export {
  runCrawl,
  extractStructuredData,
  monitorSite,
  analyzeSiteContent,
  exportCrawlData,
} from "./tasks";
