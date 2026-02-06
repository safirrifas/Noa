/**
 * NoaBot Content Analyzer - Análisis inteligente de contenido web
 */

import { invokeLLM, type Message } from "../../_core/llm";
import * as cheerio from "cheerio";
import type { PageData } from "./engine";

export interface AnalysisResult {
  url: string;
  contentType: string;
  language: string;
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  readability: {
    score: number;
    level: string;
    avgSentenceLength: number;
    avgWordLength: number;
  };
  topics: string[];
  entities: {
    people: string[];
    organizations: string[];
    locations: string[];
    products: string[];
    dates: string[];
  };
  keywords: { word: string; frequency: number; relevance: number }[];
  summary: string;
  quality: {
    score: number;
    issues: string[];
    suggestions: string[];
  };
  competitors: string[];
  technicalAnalysis: {
    hasStructuredData: boolean;
    schemaTypes: string[];
    socialTags: boolean;
    mobileFriendly: boolean;
    loadTimeEstimate: string;
  };
  analyzedAt: Date;
}

export class ContentAnalyzer {
  /**
   * Análisis completo de una página
   */
  async analyzePage(pageData: PageData): Promise<AnalysisResult> {
    const $ = cheerio.load(pageData.html);

    // Análisis básico
    const language = this.detectLanguage($, pageData.content);
    const readability = this.analyzeReadability(pageData.content);
    const keywords = this.extractKeywords(pageData.content);
    const technicalAnalysis = this.analyzeTechnical($, pageData);

    // Análisis con IA
    const aiAnalysis = await this.analyzeWithAI(pageData);

    return {
      url: pageData.url,
      contentType: aiAnalysis.contentType || "webpage",
      language,
      sentiment: aiAnalysis.sentiment || "neutral",
      readability,
      topics: aiAnalysis.topics || [],
      entities: aiAnalysis.entities || {
        people: [],
        organizations: [],
        locations: [],
        products: [],
        dates: [],
      },
      keywords,
      summary: aiAnalysis.summary || "",
      quality: aiAnalysis.quality || { score: 0, issues: [], suggestions: [] },
      competitors: aiAnalysis.competitors || [],
      technicalAnalysis,
      analyzedAt: new Date(),
    };
  }

  /**
   * Análisis comparativo de múltiples páginas
   */
  async comparePages(pages: PageData[]): Promise<{
    comparison: {
      url: string;
      contentScore: number;
      uniqueTopics: string[];
      sharedTopics: string[];
    }[];
    insights: string[];
    winner: string;
  }> {
    const analyses = await Promise.all(pages.map((p) => this.analyzePage(p)));

    // Encontrar temas compartidos
    const allTopics = analyses.flatMap((a) => a.topics);
    const topicCounts = allTopics.reduce(
      (acc, topic) => {
        acc[topic] = (acc[topic] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const sharedTopics = Object.entries(topicCounts)
      .filter(([_, count]) => count > 1)
      .map(([topic]) => topic);

    const comparison = analyses.map((analysis) => ({
      url: analysis.url,
      contentScore: analysis.quality.score,
      uniqueTopics: analysis.topics.filter((t) => !sharedTopics.includes(t)),
      sharedTopics: analysis.topics.filter((t) => sharedTopics.includes(t)),
    }));

    // Determinar ganador
    const winner = comparison.reduce((best, curr) =>
      curr.contentScore > best.contentScore ? curr : best
    ).url;

    // Generar insights
    const insights = [
      `Temas compartidos entre las páginas: ${sharedTopics.join(", ") || "ninguno"}`,
      `Mejor puntuación de contenido: ${winner}`,
      `Rango de puntuaciones: ${Math.min(...comparison.map((c) => c.contentScore))} - ${Math.max(...comparison.map((c) => c.contentScore))}`,
    ];

    return { comparison, insights, winner };
  }

  private detectLanguage($: cheerio.CheerioAPI, content: string): string {
    // Primero verificar el atributo lang
    const htmlLang = $("html").attr("lang");
    if (htmlLang) return htmlLang.split("-")[0];

    // Detectar por contenido
    const spanishWords = ["de", "la", "el", "en", "y", "que", "es", "un", "con"];
    const englishWords = ["the", "of", "and", "to", "in", "is", "it", "for"];

    const words = content.toLowerCase().split(/\s+/);
    const spanishCount = words.filter((w) => spanishWords.includes(w)).length;
    const englishCount = words.filter((w) => englishWords.includes(w)).length;

    return spanishCount > englishCount ? "es" : "en";
  }

  private analyzeReadability(content: string): AnalysisResult["readability"] {
    const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = content.split(/\s+/).filter((w) => w.length > 0);
    const syllables = words.reduce((sum, word) => sum + this.countSyllables(word), 0);

    const avgSentenceLength = sentences.length > 0 ? words.length / sentences.length : 0;
    const avgWordLength = words.length > 0 ? content.replace(/\s/g, "").length / words.length : 0;

    // Flesch Reading Ease (adaptado)
    const fleschScore = Math.max(
      0,
      Math.min(
        100,
        206.835 - 1.015 * avgSentenceLength - 84.6 * (syllables / words.length || 0)
      )
    );

    let level: string;
    if (fleschScore >= 90) level = "Muy fácil";
    else if (fleschScore >= 80) level = "Fácil";
    else if (fleschScore >= 70) level = "Bastante fácil";
    else if (fleschScore >= 60) level = "Estándar";
    else if (fleschScore >= 50) level = "Bastante difícil";
    else if (fleschScore >= 30) level = "Difícil";
    else level = "Muy difícil";

    return {
      score: Math.round(fleschScore),
      level,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      avgWordLength: Math.round(avgWordLength * 10) / 10,
    };
  }

  private countSyllables(word: string): number {
    word = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, "");
    if (word.length <= 3) return 1;

    const vowels = word.match(/[aeiouáéíóúü]+/g);
    return vowels ? vowels.length : 1;
  }

  private extractKeywords(
    content: string
  ): { word: string; frequency: number; relevance: number }[] {
    const stopWords = new Set([
      "de", "la", "el", "en", "y", "que", "es", "un", "una", "los", "las", "con",
      "para", "por", "se", "del", "al", "como", "su", "the", "of", "and", "to",
      "in", "is", "it", "for", "on", "with", "as", "be", "at", "this", "have",
      "from", "or", "an", "are", "was", "were", "been", "being", "has", "had",
    ]);

    const words = content
      .toLowerCase()
      .replace(/[^a-záéíóúüña-z\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !stopWords.has(w));

    const frequency: Record<string, number> = {};
    for (const word of words) {
      frequency[word] = (frequency[word] || 0) + 1;
    }

    const totalWords = words.length;
    return Object.entries(frequency)
      .map(([word, freq]) => ({
        word,
        frequency: freq,
        relevance: Math.round((freq / totalWords) * 1000) / 10,
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 20);
  }

  private analyzeTechnical(
    $: cheerio.CheerioAPI,
    pageData: PageData
  ): AnalysisResult["technicalAnalysis"] {
    // Schema.org types
    const schemaTypes: string[] = [];
    for (const sd of pageData.structuredData) {
      if (sd["@type"]) {
        schemaTypes.push(
          Array.isArray(sd["@type"]) ? sd["@type"].join(", ") : sd["@type"]
        );
      }
    }

    // Social tags
    const hasOgTags = $('meta[property^="og:"]').length > 0;
    const hasTwitterCards = $('meta[name^="twitter:"]').length > 0;

    // Mobile friendly indicators
    const hasViewport = $('meta[name="viewport"]').length > 0;
    const hasResponsiveImages = $("img[srcset]").length > 0;

    return {
      hasStructuredData: pageData.structuredData.length > 0,
      schemaTypes,
      socialTags: hasOgTags || hasTwitterCards,
      mobileFriendly: hasViewport,
      loadTimeEstimate:
        pageData.loadTime < 1000
          ? "Rápido"
          : pageData.loadTime < 3000
            ? "Moderado"
            : "Lento",
    };
  }

  private async analyzeWithAI(pageData: PageData): Promise<{
    contentType?: string;
    sentiment?: "positive" | "negative" | "neutral" | "mixed";
    topics?: string[];
    entities?: AnalysisResult["entities"];
    summary?: string;
    quality?: AnalysisResult["quality"];
    competitors?: string[];
  }> {
    const prompt = `Analiza el siguiente contenido web y proporciona un análisis detallado.

URL: ${pageData.url}
Título: ${pageData.title}
Descripción: ${pageData.description}

Contenido (primeros 5000 caracteres):
${pageData.content.substring(0, 5000)}

Headings:
${pageData.headings.map((h) => `${"#".repeat(h.level)} ${h.text}`).join("\n")}

Responde en JSON con esta estructura exacta:
{
  "contentType": "tipo de contenido (blog, ecommerce, landing, corporate, news, etc.)",
  "sentiment": "positive|negative|neutral|mixed",
  "topics": ["tema1", "tema2", ...],
  "entities": {
    "people": ["persona1", ...],
    "organizations": ["org1", ...],
    "locations": ["lugar1", ...],
    "products": ["producto1", ...],
    "dates": ["fecha1", ...]
  },
  "summary": "resumen de 2-3 oraciones del contenido",
  "quality": {
    "score": 0-100,
    "issues": ["problema1", ...],
    "suggestions": ["sugerencia1", ...]
  },
  "competitors": ["competidor1.com", ...] (si se mencionan o detectan)
}`;

    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "Eres un experto en análisis de contenido web. Analiza de manera objetiva y detallada.",
          },
          { role: "user", content: prompt },
        ] as Message[],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      return JSON.parse(typeof content === "string" ? content : "{}");
    } catch {
      return {};
    }
  }
}
