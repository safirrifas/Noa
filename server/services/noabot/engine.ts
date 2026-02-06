/**
 * NoaBot Engine - Motor principal de crawling
 */

import puppeteer, { Browser, Page } from "puppeteer";
import * as cheerio from "cheerio";
import { URL } from "url";

export interface NoaBotConfig {
  maxPages?: number;
  maxDepth?: number;
  delay?: number;
  timeout?: number;
  respectRobotsTxt?: boolean;
  userAgent?: string;
  includePatterns?: string[];
  excludePatterns?: string[];
  extractImages?: boolean;
  extractLinks?: boolean;
  extractMetadata?: boolean;
  executeJavaScript?: boolean;
  screenshotPages?: boolean;
  headers?: Record<string, string>;
}

export interface PageData {
  url: string;
  title: string;
  description: string;
  content: string;
  html: string;
  headings: { level: number; text: string }[];
  links: { href: string; text: string; isInternal: boolean }[];
  images: { src: string; alt: string }[];
  metadata: Record<string, string>;
  structuredData: any[];
  screenshot?: string;
  loadTime: number;
  statusCode: number;
  depth: number;
  crawledAt: Date;
}

export interface CrawlResult {
  success: boolean;
  startUrl: string;
  totalPages: number;
  pagesData: PageData[];
  sitemapGenerated: string[];
  errors: { url: string; error: string }[];
  stats: {
    totalLinks: number;
    internalLinks: number;
    externalLinks: number;
    totalImages: number;
    avgLoadTime: number;
    crawlDuration: number;
  };
}

const DEFAULT_CONFIG: Required<NoaBotConfig> = {
  maxPages: 100,
  maxDepth: 5,
  delay: 1000,
  timeout: 30000,
  respectRobotsTxt: true,
  userAgent:
    "NoaBot/1.0 (Compatible; SEO Analyzer; +https://noa.ai/bot)",
  includePatterns: [],
  excludePatterns: [
    "\\.pdf$",
    "\\.zip$",
    "\\.exe$",
    "\\.dmg$",
    "\\.(jpg|jpeg|png|gif|svg|webp)$",
    "\\.(mp3|mp4|avi|mov)$",
  ],
  extractImages: true,
  extractLinks: true,
  extractMetadata: true,
  executeJavaScript: true,
  screenshotPages: false,
  headers: {},
};

export class NoaBotEngine {
  private config: Required<NoaBotConfig>;
  private browser: Browser | null = null;
  private visitedUrls: Set<string> = new Set();
  private urlQueue: { url: string; depth: number }[] = [];
  private robotsTxtRules: Map<string, string[]> = new Map();
  private baseUrl: URL | null = null;

  constructor(config: NoaBotConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  async init(): Promise<void> {
    if (this.config.executeJavaScript) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-accelerated-2d-canvas",
          "--no-first-run",
          "--no-zygote",
          "--disable-gpu",
        ],
      });
    }
  }

  async crawl(startUrl: string): Promise<CrawlResult> {
    const startTime = Date.now();
    const pagesData: PageData[] = [];
    const errors: { url: string; error: string }[] = [];

    try {
      this.baseUrl = new URL(startUrl);
      this.visitedUrls.clear();
      this.urlQueue = [{ url: startUrl, depth: 0 }];

      // Cargar robots.txt si está habilitado
      if (this.config.respectRobotsTxt) {
        await this.loadRobotsTxt();
      }

      await this.init();

      while (
        this.urlQueue.length > 0 &&
        pagesData.length < this.config.maxPages
      ) {
        const { url, depth } = this.urlQueue.shift()!;

        if (this.visitedUrls.has(url)) continue;
        if (depth > this.config.maxDepth) continue;
        if (!this.isAllowedByRobots(url)) continue;
        if (!this.matchesPatterns(url)) continue;

        this.visitedUrls.add(url);

        try {
          const pageData = await this.crawlPage(url, depth);
          pagesData.push(pageData);

          // Agregar enlaces encontrados a la cola
          if (this.config.extractLinks) {
            for (const link of pageData.links) {
              if (link.isInternal && !this.visitedUrls.has(link.href)) {
                this.urlQueue.push({ url: link.href, depth: depth + 1 });
              }
            }
          }

          // Delay entre requests
          if (this.config.delay > 0) {
            await this.sleep(this.config.delay);
          }
        } catch (error) {
          errors.push({
            url,
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      const stats = this.calculateStats(pagesData, startTime);

      return {
        success: true,
        startUrl,
        totalPages: pagesData.length,
        pagesData,
        sitemapGenerated: pagesData.map((p) => p.url),
        errors,
        stats,
      };
    } catch (error) {
      return {
        success: false,
        startUrl,
        totalPages: 0,
        pagesData: [],
        sitemapGenerated: [],
        errors: [
          {
            url: startUrl,
            error: error instanceof Error ? error.message : "Crawl failed",
          },
        ],
        stats: {
          totalLinks: 0,
          internalLinks: 0,
          externalLinks: 0,
          totalImages: 0,
          avgLoadTime: 0,
          crawlDuration: Date.now() - startTime,
        },
      };
    } finally {
      await this.close();
    }
  }

  private async crawlPage(url: string, depth: number): Promise<PageData> {
    const startTime = Date.now();
    let html: string;
    let statusCode = 200;
    let screenshot: string | undefined;

    if (this.config.executeJavaScript && this.browser) {
      const page = await this.browser.newPage();
      try {
        await page.setUserAgent(this.config.userAgent);
        await page.setExtraHTTPHeaders(this.config.headers);
        await page.setViewport({ width: 1920, height: 1080 });

        const response = await page.goto(url, {
          waitUntil: "networkidle2",
          timeout: this.config.timeout,
        });

        statusCode = response?.status() || 200;
        html = await page.content();

        if (this.config.screenshotPages) {
          screenshot = await page.screenshot({ encoding: "base64" });
        }
      } finally {
        await page.close();
      }
    } else {
      const response = await fetch(url, {
        headers: {
          "User-Agent": this.config.userAgent,
          ...this.config.headers,
        },
      });
      statusCode = response.status;
      html = await response.text();
    }

    const loadTime = Date.now() - startTime;
    const $ = cheerio.load(html);

    // Extraer datos
    const title = $("title").text().trim();
    const description =
      $('meta[name="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      "";

    // Extraer contenido de texto (sin scripts ni estilos)
    $("script, style, nav, footer, header, aside").remove();
    const content = $("body").text().replace(/\s+/g, " ").trim();

    // Extraer headings
    const headings: { level: number; text: string }[] = [];
    $("h1, h2, h3, h4, h5, h6").each((_, el) => {
      const level = parseInt(el.tagName.substring(1));
      const text = $(el).text().trim();
      if (text) headings.push({ level, text });
    });

    // Extraer enlaces
    const links: { href: string; text: string; isInternal: boolean }[] = [];
    if (this.config.extractLinks) {
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        const text = $(el).text().trim();
        if (href) {
          const absoluteUrl = this.resolveUrl(href, url);
          if (absoluteUrl) {
            links.push({
              href: absoluteUrl,
              text,
              isInternal: this.isInternalUrl(absoluteUrl),
            });
          }
        }
      });
    }

    // Extraer imágenes
    const images: { src: string; alt: string }[] = [];
    if (this.config.extractImages) {
      $("img[src]").each((_, el) => {
        const src = $(el).attr("src");
        const alt = $(el).attr("alt") || "";
        if (src) {
          const absoluteSrc = this.resolveUrl(src, url);
          if (absoluteSrc) {
            images.push({ src: absoluteSrc, alt });
          }
        }
      });
    }

    // Extraer metadata
    const metadata: Record<string, string> = {};
    if (this.config.extractMetadata) {
      $("meta").each((_, el) => {
        const name =
          $(el).attr("name") || $(el).attr("property") || $(el).attr("http-equiv");
        const content = $(el).attr("content");
        if (name && content) {
          metadata[name] = content;
        }
      });
    }

    // Extraer datos estructurados (JSON-LD)
    const structuredData: any[] = [];
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).html() || "");
        structuredData.push(json);
      } catch {
        // Ignorar JSON inválido
      }
    });

    return {
      url,
      title,
      description,
      content: content.substring(0, 50000), // Limitar contenido
      html: html.substring(0, 500000), // Limitar HTML
      headings,
      links,
      images,
      metadata,
      structuredData,
      screenshot,
      loadTime,
      statusCode,
      depth,
      crawledAt: new Date(),
    };
  }

  private async loadRobotsTxt(): Promise<void> {
    if (!this.baseUrl) return;

    try {
      const robotsUrl = `${this.baseUrl.origin}/robots.txt`;
      const response = await fetch(robotsUrl, {
        headers: { "User-Agent": this.config.userAgent },
      });

      if (response.ok) {
        const text = await response.text();
        const disallowedPaths: string[] = [];
        const lines = text.split("\n");
        let isRelevant = false;

        for (const line of lines) {
          const trimmed = line.trim().toLowerCase();
          if (trimmed.startsWith("user-agent:")) {
            const agent = trimmed.split(":")[1]?.trim();
            isRelevant = agent === "*" || agent === "noabot";
          } else if (isRelevant && trimmed.startsWith("disallow:")) {
            const path = line.split(":")[1]?.trim();
            if (path) disallowedPaths.push(path);
          }
        }

        this.robotsTxtRules.set(this.baseUrl.origin, disallowedPaths);
      }
    } catch {
      // robots.txt no disponible o error
    }
  }

  private isAllowedByRobots(url: string): boolean {
    if (!this.config.respectRobotsTxt || !this.baseUrl) return true;

    const disallowed = this.robotsTxtRules.get(this.baseUrl.origin) || [];
    const urlPath = new URL(url).pathname;

    for (const rule of disallowed) {
      if (urlPath.startsWith(rule)) {
        return false;
      }
    }

    return true;
  }

  private matchesPatterns(url: string): boolean {
    // Verificar patrones de exclusión
    for (const pattern of this.config.excludePatterns) {
      if (new RegExp(pattern, "i").test(url)) {
        return false;
      }
    }

    // Si hay patrones de inclusión, el URL debe coincidir con alguno
    if (this.config.includePatterns.length > 0) {
      for (const pattern of this.config.includePatterns) {
        if (new RegExp(pattern, "i").test(url)) {
          return true;
        }
      }
      return false;
    }

    return true;
  }

  private isInternalUrl(url: string): boolean {
    if (!this.baseUrl) return false;
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.origin === this.baseUrl.origin;
    } catch {
      return false;
    }
  }

  private resolveUrl(href: string, baseUrl: string): string | null {
    try {
      if (href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return null;
      }
      return new URL(href, baseUrl).href;
    } catch {
      return null;
    }
  }

  private calculateStats(
    pagesData: PageData[],
    startTime: number
  ): CrawlResult["stats"] {
    let totalLinks = 0;
    let internalLinks = 0;
    let externalLinks = 0;
    let totalImages = 0;
    let totalLoadTime = 0;

    for (const page of pagesData) {
      totalLinks += page.links.length;
      internalLinks += page.links.filter((l) => l.isInternal).length;
      externalLinks += page.links.filter((l) => !l.isInternal).length;
      totalImages += page.images.length;
      totalLoadTime += page.loadTime;
    }

    return {
      totalLinks,
      internalLinks,
      externalLinks,
      totalImages,
      avgLoadTime: pagesData.length > 0 ? totalLoadTime / pagesData.length : 0,
      crawlDuration: Date.now() - startTime,
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
