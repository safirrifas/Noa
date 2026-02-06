/**
 * NoaBot Site Monitor - Monitoreo de cambios en sitios web
 */

import * as cheerio from "cheerio";
import crypto from "crypto";

export interface MonitorConfig {
  url: string;
  name: string;
  checkInterval: number; // minutos
  selectors?: string[]; // CSS selectors específicos a monitorear
  ignoreSelectors?: string[]; // Selectores a ignorar
  notifyOnChange: boolean;
  trackPrices?: boolean;
  trackContent?: boolean;
  trackAvailability?: boolean;
  keywords?: string[]; // Alertar si aparecen estas palabras
}

export interface ChangeAlert {
  type: "content" | "price" | "availability" | "keyword" | "structure";
  severity: "low" | "medium" | "high";
  field?: string;
  oldValue?: string;
  newValue?: string;
  description: string;
  detectedAt: Date;
}

export interface MonitorSnapshot {
  url: string;
  timestamp: Date;
  contentHash: string;
  title: string;
  prices: { selector: string; value: number; currency: string }[];
  availability: { selector: string; inStock: boolean }[];
  keywordsFound: string[];
  fullContent: string;
  structureHash: string;
}

export interface MonitorResult {
  url: string;
  name: string;
  currentSnapshot: MonitorSnapshot;
  previousSnapshot?: MonitorSnapshot;
  changes: ChangeAlert[];
  hasChanges: boolean;
  checkedAt: Date;
}

export class SiteMonitor {
  private configs: Map<string, MonitorConfig> = new Map();

  addMonitor(config: MonitorConfig): void {
    this.configs.set(config.url, config);
  }

  removeMonitor(url: string): void {
    this.configs.delete(url);
  }

  async checkSite(
    url: string,
    previousSnapshot?: MonitorSnapshot
  ): Promise<MonitorResult> {
    const config = this.configs.get(url) || this.getDefaultConfig(url);

    const html = await this.fetchPage(url);
    const currentSnapshot = this.createSnapshot(url, html, config);

    const changes: ChangeAlert[] = [];

    if (previousSnapshot) {
      // Detectar cambios de contenido
      if (config.trackContent !== false) {
        const contentChanges = this.detectContentChanges(
          previousSnapshot,
          currentSnapshot,
          config
        );
        changes.push(...contentChanges);
      }

      // Detectar cambios de precio
      if (config.trackPrices) {
        const priceChanges = this.detectPriceChanges(
          previousSnapshot,
          currentSnapshot
        );
        changes.push(...priceChanges);
      }

      // Detectar cambios de disponibilidad
      if (config.trackAvailability) {
        const availChanges = this.detectAvailabilityChanges(
          previousSnapshot,
          currentSnapshot
        );
        changes.push(...availChanges);
      }

      // Detectar keywords nuevas
      if (config.keywords && config.keywords.length > 0) {
        const keywordChanges = this.detectKeywordChanges(
          previousSnapshot,
          currentSnapshot,
          config.keywords
        );
        changes.push(...keywordChanges);
      }
    }

    return {
      url,
      name: config.name,
      currentSnapshot,
      previousSnapshot,
      changes,
      hasChanges: changes.length > 0,
      checkedAt: new Date(),
    };
  }

  private async fetchPage(url: string): Promise<string> {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status}`);
    }

    return response.text();
  }

  private createSnapshot(
    url: string,
    html: string,
    config: MonitorConfig
  ): MonitorSnapshot {
    const $ = cheerio.load(html);

    // Eliminar elementos a ignorar
    if (config.ignoreSelectors) {
      for (const selector of config.ignoreSelectors) {
        $(selector).remove();
      }
    }

    // Obtener contenido para hash
    let contentToHash: string;
    if (config.selectors && config.selectors.length > 0) {
      contentToHash = config.selectors
        .map((s) => $(s).text())
        .join("\n");
    } else {
      $("script, style, nav, footer, header").remove();
      contentToHash = $("body").text();
    }

    const contentHash = crypto
      .createHash("md5")
      .update(contentToHash)
      .digest("hex");

    // Hash de estructura (tags sin contenido)
    const structureHash = crypto
      .createHash("md5")
      .update($("body").html()?.replace(/>[^<]+</g, "><") || "")
      .digest("hex");

    // Extraer precios
    const prices: MonitorSnapshot["prices"] = [];
    const priceSelectors = [
      ".price",
      ".product-price",
      "[class*='price']",
      "[data-price]",
      ".amount",
    ];
    for (const selector of priceSelectors) {
      $(selector).each((_, el) => {
        const text = $(el).text();
        const match = text.match(/[\d,]+\.?\d*/);
        if (match) {
          const value = parseFloat(match[0].replace(",", ""));
          const currency = text.match(/[$€£¥]/)?.[0] || "USD";
          if (!isNaN(value)) {
            prices.push({ selector, value, currency });
          }
        }
      });
    }

    // Extraer disponibilidad
    const availability: MonitorSnapshot["availability"] = [];
    const stockSelectors = [
      ".stock",
      ".availability",
      "[class*='stock']",
      "[class*='availability']",
    ];
    for (const selector of stockSelectors) {
      $(selector).each((_, el) => {
        const text = $(el).text().toLowerCase();
        const inStock =
          text.includes("in stock") ||
          text.includes("disponible") ||
          text.includes("available") ||
          !text.includes("out of stock") &&
          !text.includes("agotado") &&
          !text.includes("no disponible");
        availability.push({ selector, inStock });
      });
    }

    // Buscar keywords
    const keywordsFound: string[] = [];
    if (config.keywords) {
      const fullText = $("body").text().toLowerCase();
      for (const keyword of config.keywords) {
        if (fullText.includes(keyword.toLowerCase())) {
          keywordsFound.push(keyword);
        }
      }
    }

    return {
      url,
      timestamp: new Date(),
      contentHash,
      title: $("title").text().trim(),
      prices,
      availability,
      keywordsFound,
      fullContent: contentToHash.substring(0, 50000),
      structureHash,
    };
  }

  private detectContentChanges(
    prev: MonitorSnapshot,
    curr: MonitorSnapshot,
    config: MonitorConfig
  ): ChangeAlert[] {
    const changes: ChangeAlert[] = [];

    if (prev.contentHash !== curr.contentHash) {
      changes.push({
        type: "content",
        severity: "medium",
        description: "El contenido de la página ha cambiado",
        oldValue: `Hash: ${prev.contentHash.substring(0, 8)}`,
        newValue: `Hash: ${curr.contentHash.substring(0, 8)}`,
        detectedAt: new Date(),
      });
    }

    if (prev.structureHash !== curr.structureHash) {
      changes.push({
        type: "structure",
        severity: "low",
        description: "La estructura HTML de la página ha cambiado",
        detectedAt: new Date(),
      });
    }

    if (prev.title !== curr.title) {
      changes.push({
        type: "content",
        severity: "medium",
        field: "title",
        oldValue: prev.title,
        newValue: curr.title,
        description: "El título de la página ha cambiado",
        detectedAt: new Date(),
      });
    }

    return changes;
  }

  private detectPriceChanges(
    prev: MonitorSnapshot,
    curr: MonitorSnapshot
  ): ChangeAlert[] {
    const changes: ChangeAlert[] = [];

    for (const currPrice of curr.prices) {
      const prevPrice = prev.prices.find(
        (p) => p.selector === currPrice.selector
      );

      if (prevPrice && prevPrice.value !== currPrice.value) {
        const percentChange =
          ((currPrice.value - prevPrice.value) / prevPrice.value) * 100;
        const severity =
          Math.abs(percentChange) > 20
            ? "high"
            : Math.abs(percentChange) > 10
              ? "medium"
              : "low";

        changes.push({
          type: "price",
          severity,
          field: currPrice.selector,
          oldValue: `${currPrice.currency}${prevPrice.value}`,
          newValue: `${currPrice.currency}${currPrice.value}`,
          description: `Precio ${percentChange > 0 ? "aumentó" : "disminuyó"} ${Math.abs(percentChange).toFixed(1)}%`,
          detectedAt: new Date(),
        });
      }
    }

    return changes;
  }

  private detectAvailabilityChanges(
    prev: MonitorSnapshot,
    curr: MonitorSnapshot
  ): ChangeAlert[] {
    const changes: ChangeAlert[] = [];

    for (const currAvail of curr.availability) {
      const prevAvail = prev.availability.find(
        (a) => a.selector === currAvail.selector
      );

      if (prevAvail && prevAvail.inStock !== currAvail.inStock) {
        changes.push({
          type: "availability",
          severity: "high",
          field: currAvail.selector,
          oldValue: prevAvail.inStock ? "En stock" : "Agotado",
          newValue: currAvail.inStock ? "En stock" : "Agotado",
          description: currAvail.inStock
            ? "¡El producto está disponible!"
            : "El producto se ha agotado",
          detectedAt: new Date(),
        });
      }
    }

    return changes;
  }

  private detectKeywordChanges(
    prev: MonitorSnapshot,
    curr: MonitorSnapshot,
    keywords: string[]
  ): ChangeAlert[] {
    const changes: ChangeAlert[] = [];

    // Keywords nuevas encontradas
    for (const keyword of curr.keywordsFound) {
      if (!prev.keywordsFound.includes(keyword)) {
        changes.push({
          type: "keyword",
          severity: "high",
          field: keyword,
          description: `Nueva aparición de keyword: "${keyword}"`,
          detectedAt: new Date(),
        });
      }
    }

    // Keywords que desaparecieron
    for (const keyword of prev.keywordsFound) {
      if (!curr.keywordsFound.includes(keyword)) {
        changes.push({
          type: "keyword",
          severity: "medium",
          field: keyword,
          description: `Keyword desapareció: "${keyword}"`,
          detectedAt: new Date(),
        });
      }
    }

    return changes;
  }

  private getDefaultConfig(url: string): MonitorConfig {
    return {
      url,
      name: new URL(url).hostname,
      checkInterval: 60,
      notifyOnChange: true,
      trackContent: true,
      trackPrices: true,
      trackAvailability: true,
    };
  }
}
