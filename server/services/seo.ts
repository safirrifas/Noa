import { invokeLLM } from "../_core/llm";

/**
 * SEO Analysis Service
 * Provides keyword analysis, search trends, and ranking evaluation
 */

export interface SeoAnalysisResult {
  success: boolean;
  keyword: string;
  searchVolume?: number;
  competition?: "low" | "medium" | "high";
  cpc?: number; // Cost per click in cents
  trend?: "rising" | "stable" | "falling";
  trendData?: Array<{ date: string; value: number }>;
  ranking?: number;
  relatedKeywords?: string[];
  suggestions?: string[];
  metrics?: Record<string, any>;
  error?: string;
}

/**
 * Analyze keyword with AI-powered insights
 */
export async function analyzeKeyword(keyword: string, targetUrl?: string): Promise<SeoAnalysisResult> {
  try {
    // Use AI to generate comprehensive keyword analysis
    const prompt = `Analiza la palabra clave "${keyword}" para SEO${targetUrl ? ` en el contexto del sitio ${targetUrl}` : ''}.

Proporciona un análisis detallado en formato JSON con la siguiente estructura:
{
  "searchVolume": número estimado de búsquedas mensuales (0-1000000),
  "competition": "low" | "medium" | "high",
  "cpc": costo por clic estimado en centavos (0-10000),
  "trend": "rising" | "stable" | "falling",
  "ranking": posición estimada actual (1-100, null si no aplica),
  "relatedKeywords": array de 5-10 palabras clave relacionadas,
  "suggestions": array de 3-5 recomendaciones específicas para mejorar el posicionamiento,
  "metrics": {
    "difficulty": número 0-100 indicando dificultad de posicionamiento,
    "opportunity": número 0-100 indicando oportunidad de ranking,
    "intent": "informational" | "navigational" | "transactional" | "commercial"
  }
}

Basa tu análisis en conocimiento general de SEO y tendencias de búsqueda.`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Eres un experto en SEO y análisis de palabras clave. Proporciona análisis precisos y accionables basados en mejores prácticas de SEO."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "seo_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              searchVolume: { type: "number" },
              competition: { type: "string", enum: ["low", "medium", "high"] },
              cpc: { type: "number" },
              trend: { type: "string", enum: ["rising", "stable", "falling"] },
              ranking: { type: ["number", "null"] },
              relatedKeywords: {
                type: "array",
                items: { type: "string" }
              },
              suggestions: {
                type: "array",
                items: { type: "string" }
              },
              metrics: {
                type: "object",
                properties: {
                  difficulty: { type: "number" },
                  opportunity: { type: "number" },
                  intent: { type: "string", enum: ["informational", "navigational", "transactional", "commercial"] }
                },
                required: ["difficulty", "opportunity", "intent"],
                additionalProperties: false
              }
            },
            required: ["searchVolume", "competition", "cpc", "trend", "relatedKeywords", "suggestions", "metrics"],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const analysis = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

    // Get real trend data from Google Trends API (with fallback)
    const trendData = await getRealTrendData(keyword);

    return {
      success: true,
      keyword,
      searchVolume: analysis.searchVolume,
      competition: analysis.competition,
      cpc: analysis.cpc,
      trend: analysis.trend,
      trendData,
      ranking: analysis.ranking,
      relatedKeywords: analysis.relatedKeywords,
      suggestions: analysis.suggestions,
      metrics: analysis.metrics,
    };
  } catch (error) {
    console.error("[SEO] Keyword analysis error:", error);
    return {
      success: false,
      keyword,
      error: error instanceof Error ? error.message : "Unknown error during analysis",
    };
  }
}

/**
 * Compare multiple keywords
 */
export async function compareKeywords(keywords: string[]): Promise<{
  success: boolean;
  comparisons: Array<SeoAnalysisResult>;
  recommendation?: string;
  error?: string;
}> {
  try {
    if (keywords.length === 0) {
      throw new Error("At least one keyword is required");
    }

    if (keywords.length > 10) {
      throw new Error("Maximum 10 keywords allowed for comparison");
    }

    // Analyze each keyword
    const analyses = await Promise.all(
      keywords.map(keyword => analyzeKeyword(keyword))
    );

    // Generate comparison recommendation
    const prompt = `Basándote en el análisis de estas palabras clave:
${analyses.map((a, i) => `${i + 1}. "${a.keyword}": volumen ${a.searchVolume}, competencia ${a.competition}, tendencia ${a.trend}`).join('\n')}

Proporciona una recomendación de cuál palabra clave priorizar y por qué (máximo 200 palabras).`;

    const recResponse = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Eres un experto en estrategia SEO. Proporciona recomendaciones claras y accionables."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    });

    const recContent = recResponse.choices[0]?.message?.content;
    const recommendation = typeof recContent === 'string' ? recContent : "No se pudo generar recomendación";

    return {
      success: true,
      comparisons: analyses,
      recommendation,
    };
  } catch (error) {
    console.error("[SEO] Keyword comparison error:", error);
    return {
      success: false,
      comparisons: [],
      error: error instanceof Error ? error.message : "Unknown error during comparison",
    };
  }
}

/**
 * Get keyword suggestions based on a seed keyword
 */
export async function getKeywordSuggestions(seedKeyword: string, count: number = 10): Promise<{
  success: boolean;
  suggestions: string[];
  error?: string;
}> {
  try {
    const prompt = `Genera ${count} sugerencias de palabras clave relacionadas con "${seedKeyword}" para SEO.
Las sugerencias deben ser:
- Relevantes y específicas
- Variadas en intención de búsqueda (informacional, transaccional, etc.)
- Incluir long-tail keywords
- Ordenadas por potencial de tráfico

Devuelve solo un array JSON de strings, sin explicaciones adicionales.`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Eres un experto en investigación de palabras clave SEO."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "keyword_suggestions",
          strict: true,
          schema: {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["suggestions"],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

    return {
      success: true,
      suggestions: result.suggestions,
    };
  } catch (error) {
    console.error("[SEO] Keyword suggestions error:", error);
    return {
      success: false,
      suggestions: [],
      error: error instanceof Error ? error.message : "Unknown error getting suggestions",
    };
  }
}

/**
 * Get real trend data from Google Trends API
 * Falls back to simulated data if API fails
 */
async function getRealTrendData(keyword: string): Promise<Array<{ date: string; value: number }>> {
  try {
    const googleTrends = await import("google-trends-api");
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 12);

    const result = await googleTrends.default.interestOverTime({
      keyword: keyword,
      startTime: startDate,
      endTime: endDate,
    });

    const parsed = JSON.parse(result);
    const timelineData = parsed?.default?.timelineData || [];

    if (timelineData.length === 0) {
      throw new Error("No trend data available");
    }

    // Transform Google Trends data to our format
    const trendData = timelineData.map((point: any) => ({
      date: new Date(parseInt(point.time) * 1000).toISOString().split('T')[0],
      value: point.value[0] || 0,
    }));

    return trendData;
  } catch (error) {
    console.warn("[SEO] Failed to fetch real trend data, using fallback:", error);
    // Fallback to simulated data
    return generateSimulatedTrendData("stable");
  }
}

/**
 * Generate simulated trend data (fallback)
 */
function generateSimulatedTrendData(trend: "rising" | "stable" | "falling"): Array<{ date: string; value: number }> {
  const data: Array<{ date: string; value: number }> = [];
  const now = new Date();
  
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now);
    date.setMonth(date.getMonth() - i);
    
    let value: number;
    const baseValue = 50;
    const variance = Math.random() * 10 - 5; // -5 to +5
    
    if (trend === "rising") {
      value = baseValue + (11 - i) * 3 + variance;
    } else if (trend === "falling") {
      value = baseValue + i * 3 + variance;
    } else {
      value = baseValue + variance;
    }
    
    // Ensure value is between 0 and 100
    value = Math.max(0, Math.min(100, value));
    
    data.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(value)
    });
  }
  
  return data;
}
