/**
 * NoaBot Tasks - Tareas de alto nivel
 */

import { NoaBotEngine, type NoaBotConfig, type CrawlResult } from "./engine";
import { DataExtractor, type ExtractionSchema, type ExtractedData } from "./extractor";
import { SiteMonitor, type MonitorConfig, type MonitorResult } from "./monitor";
import { ContentAnalyzer, type AnalysisResult } from "./analyzer";

/**
 * Ejecuta un crawl completo de un sitio web
 */
export async function runCrawl(
  url: string,
  config?: NoaBotConfig
): Promise<CrawlResult> {
  const engine = new NoaBotEngine(config);
  return engine.crawl(url);
}

/**
 * Extrae datos estructurados de una página o lista de páginas
 */
export async function extractStructuredData(
  urls: string | string[],
  schema?: ExtractionSchema,
  options?: {
    executeJavaScript?: boolean;
    extractType?: "auto" | "products" | "articles" | "contact";
  }
): Promise<ExtractedData[]> {
  const extractor = new DataExtractor();
  const urlList = Array.isArray(urls) ? urls : [urls];
  const results: ExtractedData[] = [];

  for (const url of urlList) {
    try {
      const html = await fetchHtml(url, options?.executeJavaScript);

      let data: ExtractedData;
      if (schema) {
        data = await extractor.extractWithSchema(html, url, schema);
      } else {
        switch (options?.extractType) {
          case "products":
            data = await extractor.extractProducts(html, url);
            break;
          case "articles":
            data = await extractor.extractArticles(html, url);
            break;
          case "contact":
            data = await extractor.extractContactInfo(html, url);
            break;
          default:
            data = await extractor.extractAutomatic(html, url);
        }
      }

      results.push(data);
    } catch (error) {
      results.push({
        success: false,
        url,
        schema: schema?.name || "unknown",
        data: {},
        confidence: 0,
        extractedAt: new Date(),
        errors: [error instanceof Error ? error.message : "Extraction failed"],
      });
    }
  }

  return results;
}

/**
 * Monitorea un sitio web para detectar cambios
 */
export async function monitorSite(
  config: MonitorConfig,
  previousSnapshot?: any
): Promise<MonitorResult> {
  const monitor = new SiteMonitor();
  monitor.addMonitor(config);
  return monitor.checkSite(config.url, previousSnapshot);
}

/**
 * Analiza el contenido de un sitio web
 */
export async function analyzeSiteContent(
  url: string,
  options?: {
    depth?: number;
    maxPages?: number;
  }
): Promise<{
  mainPage: AnalysisResult;
  additionalPages?: AnalysisResult[];
  siteOverview: {
    totalPages: number;
    avgQualityScore: number;
    mainTopics: string[];
    contentTypes: string[];
    languages: string[];
  };
}> {
  const engine = new NoaBotEngine({
    maxPages: options?.maxPages || 10,
    maxDepth: options?.depth || 2,
    extractMetadata: true,
    extractLinks: true,
  });

  const crawlResult = await engine.crawl(url);
  const analyzer = new ContentAnalyzer();

  // Analizar página principal
  const mainPageData = crawlResult.pagesData[0];
  const mainPage = await analyzer.analyzePage(mainPageData);

  // Analizar páginas adicionales
  const additionalPages: AnalysisResult[] = [];
  for (const pageData of crawlResult.pagesData.slice(1, 6)) {
    const analysis = await analyzer.analyzePage(pageData);
    additionalPages.push(analysis);
  }

  // Generar resumen del sitio
  const allAnalyses = [mainPage, ...additionalPages];
  const allTopics = allAnalyses.flatMap((a) => a.topics);
  const topicCounts = allTopics.reduce(
    (acc, t) => {
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const siteOverview = {
    totalPages: crawlResult.totalPages,
    avgQualityScore:
      allAnalyses.reduce((sum, a) => sum + a.quality.score, 0) / allAnalyses.length,
    mainTopics: Object.entries(topicCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([t]) => t),
    contentTypes: Array.from(new Set(allAnalyses.map((a) => a.contentType))),
    languages: Array.from(new Set(allAnalyses.map((a) => a.language))),
  };

  return {
    mainPage,
    additionalPages: additionalPages.length > 0 ? additionalPages : undefined,
    siteOverview,
  };
}

/**
 * Exporta datos de crawl a diferentes formatos
 */
export async function exportCrawlData(
  crawlResult: CrawlResult,
  format: "json" | "csv" | "xml" | "sitemap"
): Promise<string> {
  switch (format) {
    case "json":
      return JSON.stringify(crawlResult, null, 2);

    case "csv": {
      const headers = [
        "url",
        "title",
        "description",
        "statusCode",
        "loadTime",
        "depth",
        "linksCount",
        "imagesCount",
      ];
      const rows = crawlResult.pagesData.map((p) => [
        p.url,
        `"${p.title.replace(/"/g, '""')}"`,
        `"${p.description.replace(/"/g, '""')}"`,
        p.statusCode,
        p.loadTime,
        p.depth,
        p.links.length,
        p.images.length,
      ]);
      return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    }

    case "xml": {
      const xmlItems = crawlResult.pagesData
        .map(
          (p) => `  <page>
    <url>${escapeXml(p.url)}</url>
    <title>${escapeXml(p.title)}</title>
    <description>${escapeXml(p.description)}</description>
    <statusCode>${p.statusCode}</statusCode>
    <loadTime>${p.loadTime}</loadTime>
    <depth>${p.depth}</depth>
    <crawledAt>${p.crawledAt.toISOString()}</crawledAt>
  </page>`
        )
        .join("\n");

      return `<?xml version="1.0" encoding="UTF-8"?>
<crawlResult>
  <startUrl>${escapeXml(crawlResult.startUrl)}</startUrl>
  <totalPages>${crawlResult.totalPages}</totalPages>
  <pages>
${xmlItems}
  </pages>
</crawlResult>`;
    }

    case "sitemap": {
      const sitemapItems = crawlResult.pagesData
        .map(
          (p) => `  <url>
    <loc>${escapeXml(p.url)}</loc>
    <lastmod>${p.crawledAt.toISOString().split("T")[0]}</lastmod>
    <priority>${(1 - p.depth * 0.2).toFixed(1)}</priority>
  </url>`
        )
        .join("\n");

      return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapItems}
</urlset>`;
    }

    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}

// Helpers
async function fetchHtml(url: string, executeJS?: boolean): Promise<string> {
  if (executeJS) {
    const puppeteer = await import("puppeteer");
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    try {
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
      return await page.content();
    } finally {
      await browser.close();
    }
  } else {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    return response.text();
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
