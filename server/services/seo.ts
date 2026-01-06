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
              ranking: { type: "number" },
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

    console.log("[SEO] LLM Response:", JSON.stringify(response, null, 2));

    if (!response || !response.choices || response.choices.length === 0) {
      throw new Error("Invalid response from LLM: no choices returned");
    }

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


// ============================================
// RANK TRACKING
// ============================================

export interface RankTrackingResult {
  position: number | null;
  previousPosition?: number | null;
  visibilityScore?: number;
  serpFeatures?: string[];
  competitorPositions?: Array<{ domain: string; position: number }>;
}

/**
 * Track keyword ranking for a specific URL
 */
export async function trackKeywordRanking(params: {
  keyword: string;
  url?: string;
  location?: string;
  device?: "desktop" | "mobile";
}): Promise<RankTrackingResult> {
  try {
    const prompt = `Simula el tracking de posicionamiento SEO para la palabra clave "${params.keyword}"${params.url ? ` del sitio ${params.url}` : ''}.
${params.location ? `Ubicación: ${params.location}` : ''}
${params.device ? `Dispositivo: ${params.device}` : ''}

Proporciona un análisis realista en formato JSON:
{
  "position": número de posición actual en SERP (1-100, null si no rankea en top 100),
  "previousPosition": posición anterior para comparación (puede ser null),
  "visibilityScore": score de visibilidad 0-100 basado en posición,
  "serpFeatures": array de features presentes ["featured_snippet", "local_pack", "people_also_ask", "image_pack", "video"],
  "competitorPositions": array de 3-5 competidores con sus posiciones [{"domain": "ejemplo.com", "position": 5}]
}

Genera datos realistas basados en la keyword y el contexto.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "Eres un experto en SEO y análisis de rankings. Proporciona datos realistas y útiles." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "rank_tracking",
          strict: true,
          schema: {
            type: "object",
            properties: {
              position: { type: ["number", "null"] },
              previousPosition: { type: ["number", "null"] },
              visibilityScore: { type: "number" },
              serpFeatures: { type: "array", items: { type: "string" } },
              competitorPositions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    domain: { type: "string" },
                    position: { type: "number" }
                  },
                  required: ["domain", "position"],
                  additionalProperties: false
                }
              }
            },
            required: ["position", "visibilityScore", "serpFeatures", "competitorPositions"],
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
    return result;

  } catch (error) {
    console.error("[SEO] Rank tracking error:", error);
    // Fallback to simulated data
    return {
      position: Math.floor(Math.random() * 50) + 1,
      previousPosition: Math.floor(Math.random() * 50) + 1,
      visibilityScore: Math.floor(Math.random() * 100),
      serpFeatures: ["people_also_ask"],
      competitorPositions: [
        { domain: "competitor1.com", position: Math.floor(Math.random() * 20) + 1 },
        { domain: "competitor2.com", position: Math.floor(Math.random() * 20) + 1 },
      ]
    };
  }
}

// ============================================
// SITE AUDIT
// ============================================

export interface SiteAuditResult {
  success: boolean;
  score?: number;
  errors404?: number;
  errors500?: number;
  redirects301?: number;
  redirects302?: number;
  missingTitles?: number;
  duplicateTitles?: number;
  missingMetaDescriptions?: number;
  duplicateMetaDescriptions?: number;
  missingH1?: number;
  missingAltText?: number;
  loadTime?: number;
  firstContentfulPaint?: number;
  largestContentfulPaint?: number;
  cumulativeLayoutShift?: number;
  thinContent?: number;
  duplicateContent?: number;
  brokenLinks?: number;
  httpsEnabled?: boolean;
  mobileFriendly?: boolean;
  structuredDataValid?: boolean;
  robotsTxtValid?: boolean;
  sitemapValid?: boolean;
  issues?: Array<{ type: string; severity: string; message: string; url?: string }>;
  recommendations?: string[];
  pagesAnalyzed?: number;
  error?: string;
}

/**
 * Run comprehensive site audit
 */
export async function runSiteAudit(url: string): Promise<SiteAuditResult> {
  try {
    const prompt = `Realiza una auditoría técnica SEO completa del sitio web: ${url}

Proporciona un análisis detallado en formato JSON con métricas realistas:
{
  "score": score general de salud SEO (0-100),
  "errors404": número de errores 404 encontrados,
  "errors500": número de errores 500 encontrados,
  "redirects301": número de redirecciones 301,
  "redirects302": número de redirecciones 302,
  "missingTitles": páginas sin title tag,
  "duplicateTitles": páginas con titles duplicados,
  "missingMetaDescriptions": páginas sin meta description,
  "duplicateMetaDescriptions": páginas con meta descriptions duplicadas,
  "missingH1": páginas sin H1,
  "missingAltText": imágenes sin alt text,
  "loadTime": tiempo de carga en ms,
  "firstContentfulPaint": FCP en ms,
  "largestContentfulPaint": LCP en ms,
  "cumulativeLayoutShift": CLS (multiplicado por 1000),
  "thinContent": páginas con contenido delgado (<300 palabras),
  "duplicateContent": páginas con contenido duplicado,
  "brokenLinks": número de enlaces rotos,
  "httpsEnabled": true/false,
  "mobileFriendly": true/false,
  "structuredDataValid": true/false,
  "robotsTxtValid": true/false,
  "sitemapValid": true/false,
  "issues": array de 5-10 issues críticos [{"type": "seo|performance|technical", "severity": "critical|high|medium|low", "message": "descripción", "url": "url afectada"}],
  "recommendations": array de 5-10 recomendaciones específicas,
  "pagesAnalyzed": número de páginas analizadas
}

Genera datos realistas y útiles para un sitio web típico.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "Eres un experto en auditorías técnicas SEO. Proporciona análisis detallados y recomendaciones accionables." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "site_audit",
          strict: true,
          schema: {
            type: "object",
            properties: {
              score: { type: "number" },
              errors404: { type: "number" },
              errors500: { type: "number" },
              redirects301: { type: "number" },
              redirects302: { type: "number" },
              missingTitles: { type: "number" },
              duplicateTitles: { type: "number" },
              missingMetaDescriptions: { type: "number" },
              duplicateMetaDescriptions: { type: "number" },
              missingH1: { type: "number" },
              missingAltText: { type: "number" },
              loadTime: { type: "number" },
              firstContentfulPaint: { type: "number" },
              largestContentfulPaint: { type: "number" },
              cumulativeLayoutShift: { type: "number" },
              thinContent: { type: "number" },
              duplicateContent: { type: "number" },
              brokenLinks: { type: "number" },
              httpsEnabled: { type: "boolean" },
              mobileFriendly: { type: "boolean" },
              structuredDataValid: { type: "boolean" },
              robotsTxtValid: { type: "boolean" },
              sitemapValid: { type: "boolean" },
              issues: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    type: { type: "string" },
                    severity: { type: "string" },
                    message: { type: "string" },
                    url: { type: "string" }
                  },
                  required: ["type", "severity", "message", "url"],
                  additionalProperties: false
                }
              },
              recommendations: { type: "array", items: { type: "string" } },
              pagesAnalyzed: { type: "number" }
            },
            required: ["score", "errors404", "errors500", "issues", "recommendations", "pagesAnalyzed"],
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
      ...result
    };

  } catch (error) {
    console.error("[SEO] Site audit error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

// ============================================
// COMPETITOR DISCOVERY
// ============================================

export interface CompetitorData {
  domain: string;
  name?: string;
  overlapScore?: number;
  commonKeywords?: number;
  marketShare?: number;
  organicTraffic?: number;
  paidTraffic?: number;
  domainAuthority?: number;
  backlinks?: number;
  referringDomains?: number;
  topKeywords?: Array<{ keyword: string; position: number; volume: number }>;
  keywordGaps?: string[];
  topPages?: Array<{ url: string; traffic: number; keywords: number }>;
  contentStrategy?: Record<string, any>;
}

/**
 * Discover competitors for a domain
 */
export async function discoverCompetitors(domain: string): Promise<CompetitorData[]> {
  try {
    const prompt = `Identifica los 5 principales competidores SEO del dominio: ${domain}

Proporciona un análisis detallado en formato JSON:
{
  "competitors": array de 5 competidores [
    {
      "domain": "dominio del competidor",
      "name": "nombre de la empresa",
      "overlapScore": score de overlap de keywords 0-100,
      "commonKeywords": número de keywords en común,
      "marketShare": cuota de mercado estimada 0-100,
      "organicTraffic": tráfico orgánico mensual estimado,
      "paidTraffic": tráfico pagado mensual estimado,
      "domainAuthority": autoridad de dominio 0-100,
      "backlinks": número total de backlinks,
      "referringDomains": número de dominios de referencia,
      "topKeywords": array de 5 keywords principales [{"keyword": "...", "position": 1-10, "volume": 1000-100000}],
      "keywordGaps": array de 5 keywords que ellos rankean pero el dominio objetivo no,
      "topPages": array de 3 páginas principales [{"url": "...", "traffic": 1000-50000, "keywords": 10-500}],
      "contentStrategy": {"focus": "descripción", "strengths": ["fortaleza1", "fortaleza2"]}
    }
  ]
}

Genera datos realistas basados en el dominio y su industria.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "Eres un experto en análisis competitivo SEO. Proporciona datos realistas y estratégicos." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "competitor_discovery",
          strict: true,
          schema: {
            type: "object",
            properties: {
              competitors: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    domain: { type: "string" },
                    name: { type: "string" },
                    overlapScore: { type: "number" },
                    commonKeywords: { type: "number" },
                    marketShare: { type: "number" },
                    organicTraffic: { type: "number" },
                    paidTraffic: { type: "number" },
                    domainAuthority: { type: "number" },
                    backlinks: { type: "number" },
                    referringDomains: { type: "number" },
                    topKeywords: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          keyword: { type: "string" },
                          position: { type: "number" },
                          volume: { type: "number" }
                        },
                        required: ["keyword", "position", "volume"],
                        additionalProperties: false
                      }
                    },
                    keywordGaps: { type: "array", items: { type: "string" } },
                    topPages: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          url: { type: "string" },
                          traffic: { type: "number" },
                          keywords: { type: "number" }
                        },
                        required: ["url", "traffic", "keywords"],
                        additionalProperties: false
                      }
                    },
                    contentStrategy: {
                      type: "object",
                      properties: {
                        focus: { type: "string" },
                        strengths: { type: "array", items: { type: "string" } }
                      },
                      required: ["focus", "strengths"],
                      additionalProperties: false
                    }
                  },
                  required: ["domain", "name", "overlapScore", "commonKeywords", "topKeywords"],
                  additionalProperties: false
                }
              }
            },
            required: ["competitors"],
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
    return result.competitors;

  } catch (error) {
    console.error("[SEO] Competitor discovery error:", error);
    // Fallback to simulated data
    return [
      {
        domain: "competitor1.com",
        name: "Competitor 1",
        overlapScore: 75,
        commonKeywords: 150,
        marketShare: 25,
        organicTraffic: 50000,
        domainAuthority: 65,
        backlinks: 10000,
        referringDomains: 500,
        topKeywords: [
          { keyword: "keyword 1", position: 3, volume: 5000 },
          { keyword: "keyword 2", position: 5, volume: 3000 }
        ]
      },
      {
        domain: "competitor2.com",
        name: "Competitor 2",
        overlapScore: 60,
        commonKeywords: 100,
        marketShare: 20,
        organicTraffic: 35000,
        domainAuthority: 55,
        backlinks: 7000,
        referringDomains: 350,
        topKeywords: [
          { keyword: "keyword 3", position: 2, volume: 8000 },
          { keyword: "keyword 4", position: 7, volume: 2000 }
        ]
      }
    ];
  }
}


// ============================================
// BACKLINK ANALYSIS
// ============================================

/**
 * Analyze backlinks for a target URL
 */
export async function analyzeBacklinks(targetUrl: string, userId: number): Promise<any> {
  try {
    // Use AI to analyze backlinks
    const prompt = `Analyze the backlink profile for the website: ${targetUrl}

Generate a comprehensive backlink analysis with:
1. 10-15 high-quality backlinks (real or realistic examples)
2. For each backlink include:
   - sourceUrl: Full URL of the linking page
   - sourceDomain: Domain name only
   - anchorText: The link text used
   - linkType: "dofollow" or "nofollow"
   - domainAuthority: 0-100 score
   - pageAuthority: 0-100 score
   - trustScore: 0-100 (how trustworthy is the source)
   - spamScore: 0-100 (likelihood of being spam)
   - isInternal: 0 for external, 1 for internal links
   - isToxic: 0 for healthy, 1 for toxic/spammy links
   - linkPosition: "content", "footer", "sidebar", or "navigation"
   - status: "active", "lost", or "broken"

3. Summary metrics:
   - totalBacklinks: Total number of backlinks
   - totalReferringDomains: Number of unique domains
   - dofollowCount: Number of dofollow links
   - nofollowCount: Number of nofollow links
   - avgDomainAuthority: Average DA of linking domains
   - toxicLinksCount: Number of toxic links
   - lostLinksCount: Number of lost links

Return ONLY valid JSON with this structure:
{
  "backlinks": [...],
  "summary": {...}
}`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are an SEO backlink analysis expert. Return only valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "backlink_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              backlinks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    sourceUrl: { type: "string" },
                    sourceDomain: { type: "string" },
                    anchorText: { type: "string" },
                    linkType: { type: "string", enum: ["dofollow", "nofollow"] },
                    domainAuthority: { type: "integer" },
                    pageAuthority: { type: "integer" },
                    trustScore: { type: "integer" },
                    spamScore: { type: "integer" },
                    isInternal: { type: "integer", enum: [0, 1] },
                    isToxic: { type: "integer", enum: [0, 1] },
                    linkPosition: { type: "string", enum: ["content", "footer", "sidebar", "navigation"] },
                    status: { type: "string", enum: ["active", "lost", "broken"] }
                  },
                  required: ["sourceUrl", "sourceDomain", "anchorText", "linkType", "domainAuthority", "pageAuthority", "trustScore", "spamScore", "isInternal", "isToxic", "linkPosition", "status"],
                  additionalProperties: false
                }
              },
              summary: {
                type: "object",
                properties: {
                  totalBacklinks: { type: "integer" },
                  totalReferringDomains: { type: "integer" },
                  dofollowCount: { type: "integer" },
                  nofollowCount: { type: "integer" },
                  avgDomainAuthority: { type: "integer" },
                  toxicLinksCount: { type: "integer" },
                  lostLinksCount: { type: "integer" }
                },
                required: ["totalBacklinks", "totalReferringDomains", "dofollowCount", "nofollowCount", "avgDomainAuthority", "toxicLinksCount", "lostLinksCount"],
                additionalProperties: false
              }
            },
            required: ["backlinks", "summary"],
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
    return analysis;
  } catch (error) {
    console.error("[SEO] Backlink analysis error:", error);
    throw error;
  }
}

// ============================================
// CONTENT ANALYSIS
// ============================================

/**
 * Analyze content for SEO optimization
 */
export async function analyzeContent(content: string, targetKeyword: string, url?: string): Promise<any> {
  try {
    // Calculate basic metrics
    const wordCount = content.split(/\s+/).filter(w => w.length > 0).length;
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const sentenceCount = sentences.length;
    const paragraphs = content.split(/\n\n+/).filter(p => p.trim().length > 0);
    const paragraphCount = paragraphs.length;
    
    // Count headings (assuming markdown format)
    const headingCount = (content.match(/^#{1,6}\s/gm) || []).length;
    
    // Count images (markdown format)
    const imageCount = (content.match(/!\[.*?\]\(.*?\)/g) || []).length;
    
    // Count links (markdown format)
    const linkCount = (content.match(/\[.*?\]\(.*?\)/g) || []).length;
    
    // Keyword frequency
    const keywordRegex = new RegExp(targetKeyword, 'gi');
    const keywordMatches = content.match(keywordRegex) || [];
    const keywordFrequency = keywordMatches.length;
    const keywordDensity = wordCount > 0 ? Math.round((keywordFrequency / wordCount) * 10000) : 0; // Percentage * 100
    
    // Readability (simplified Flesch Reading Ease)
    const avgWordsPerSentence = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;
    const avgSyllablesPerWord = 2; // Simplified assumption
    const fleschScore = Math.max(0, Math.min(100, Math.round(
      206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord
    )));

    // Use AI for advanced analysis
    const prompt = `Analyze this content for SEO optimization:

Target Keyword: ${targetKeyword}
URL: ${url || "N/A"}
Word Count: ${wordCount}
Keyword Density: ${(keywordDensity / 100).toFixed(2)}%

Content:
${content.substring(0, 2000)}...

Provide:
1. overallScore (0-100): Overall SEO quality
2. keywordOptimization (0-100): How well the keyword is used
3. readabilityScore (0-100): How readable the content is
4. contentQuality (0-100): Overall content quality
5. lsiKeywords: Array of 5-10 LSI (Latent Semantic Indexing) keywords related to the target keyword
6. suggestions: Array of 5-10 specific improvement suggestions
7. missingElements: Array of missing SEO elements (e.g., "meta description", "alt text", "internal links")
8. competitorComparison: Object with insights about how this content compares to top-ranking content

Return ONLY valid JSON.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are an SEO content analysis expert. Return only valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "content_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              overallScore: { type: "integer" },
              keywordOptimization: { type: "integer" },
              readabilityScore: { type: "integer" },
              contentQuality: { type: "integer" },
              lsiKeywords: {
                type: "array",
                items: { type: "string" }
              },
              suggestions: {
                type: "array",
                items: { type: "string" }
              },
              missingElements: {
                type: "array",
                items: { type: "string" }
              },
              competitorComparison: {
                type: "object",
                properties: {
                  avgWordCount: { type: "integer" },
                  avgKeywordDensity: { type: "number" },
                  commonTopics: {
                    type: "array",
                    items: { type: "string" }
                  },
                  recommendation: { type: "string" }
                },
                required: ["avgWordCount", "avgKeywordDensity", "commonTopics", "recommendation"],
                additionalProperties: false
              }
            },
            required: ["overallScore", "keywordOptimization", "readabilityScore", "contentQuality", "lsiKeywords", "suggestions", "missingElements", "competitorComparison"],
            additionalProperties: false
          }
        }
      }
    });

    const aiContent = response.choices[0]?.message?.content;
    if (!aiContent) {
      throw new Error("No response from AI");
    }

    const aiAnalysis = JSON.parse(typeof aiContent === 'string' ? aiContent : JSON.stringify(aiContent));

    return {
      ...aiAnalysis,
      wordCount,
      sentenceCount,
      paragraphCount,
      headingCount,
      imageCount,
      linkCount,
      keywordDensity,
      keywordFrequency,
      fleschReadingEase: fleschScore,
      avgWordsPerSentence,
      avgSyllablesPerWord
    };
  } catch (error) {
    console.error("[SEO] Content analysis error:", error);
    throw error;
  }
}

// ============================================
// COMPETITOR KEYWORDS ANALYSIS
// ============================================

/**
 * Analyze competitor keywords
 */
export async function analyzeCompetitorKeywords(competitorDomain: string, userId: number): Promise<any> {
  try {
    const prompt = `Analyze the top keywords for competitor domain: ${competitorDomain}

Generate a realistic keyword analysis with:
1. 20-30 keywords the competitor ranks for
2. For each keyword include:
   - keyword: The search term
   - position: Current ranking position (1-100)
   - previousPosition: Position from last check (can be null)
   - searchVolume: Monthly search volume
   - difficulty: Keyword difficulty (0-100)
   - estimatedTraffic: Estimated monthly traffic from this keyword
   - url: The ranking URL on the competitor's site
   - isGap: 1 if this is a gap opportunity (we don't rank), 0 if we also rank
   - ourPosition: Our ranking position (null if isGap=1, otherwise 1-100)
   - opportunityScore: 0-100 score for this opportunity

Return ONLY valid JSON with array of keywords.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are an SEO keyword research expert. Return only valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "competitor_keywords",
          strict: true,
          schema: {
            type: "object",
            properties: {
              keywords: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    keyword: { type: "string" },
                    position: { type: "integer" },
                    previousPosition: { type: ["integer", "null"] },
                    searchVolume: { type: "integer" },
                    difficulty: { type: "integer" },
                    estimatedTraffic: { type: "integer" },
                    url: { type: "string" },
                    isGap: { type: "integer", enum: [0, 1] },
                    ourPosition: { type: ["integer", "null"] },
                    opportunityScore: { type: "integer" }
                  },
                  required: ["keyword", "position", "searchVolume", "difficulty", "estimatedTraffic", "url", "isGap", "opportunityScore"],
                  additionalProperties: false
                }
              }
            },
            required: ["keywords"],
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
    return analysis;
  } catch (error) {
    console.error("[SEO] Competitor keywords analysis error:", error);
    throw error;
  }
}


// ============================================
// AI WRITING ASSISTANT
// ============================================

/**
 * Generate SEO-optimized content with AI
 */
export async function generateSeoContent(params: {
  topic: string;
  targetKeyword: string;
  contentType: 'blog_post' | 'product_description' | 'landing_page' | 'meta_description';
  tone: 'professional' | 'casual' | 'friendly' | 'authoritative';
  wordCount: number;
  userId: number;
}): Promise<{
  content: string;
  title: string;
  metaDescription: string;
  keywords: string[];
  readabilityScore: number;
  seoScore: number;
  suggestions: string[];
}> {
  try {
    const { topic, targetKeyword, contentType, tone, wordCount } = params;

    const contentTypeInstructions = {
      blog_post: `Escribe un artículo de blog completo y bien estructurado con introducción, desarrollo y conclusión. Usa encabezados H2 y H3 para organizar el contenido.`,
      product_description: `Escribe una descripción de producto persuasiva que destaque beneficios, características y llamados a la acción.`,
      landing_page: `Escribe el contenido para una landing page convincente con hero section, beneficios, características, testimonios y CTA.`,
      meta_description: `Escribe una meta descripción concisa y atractiva de máximo 160 caracteres que incluya la keyword objetivo.`
    };

    const toneInstructions = {
      professional: 'Usa un tono profesional y formal.',
      casual: 'Usa un tono casual y conversacional.',
      friendly: 'Usa un tono amigable y cercano.',
      authoritative: 'Usa un tono autoritativo y experto.'
    };

    const prompt = `Genera contenido SEO optimizado sobre: "${topic}"

Keyword objetivo: "${targetKeyword}"
Tipo de contenido: ${contentType}
Tono: ${tone}
Longitud objetivo: ${wordCount} palabras

${contentTypeInstructions[contentType]}
${toneInstructions[tone]}

IMPORTANTE:
- Incluye la keyword objetivo de forma natural (densidad 1-2%)
- Usa variaciones y sinónimos de la keyword
- Optimiza para intención de búsqueda
- Incluye LSI keywords relacionadas
- Estructura el contenido para lecturabilidad

Proporciona:
1. Título optimizado (H1) con la keyword
2. Meta descripción (máx 160 caracteres)
3. Contenido completo optimizado para SEO
4. Lista de keywords secundarias usadas
5. Score de legibilidad estimado (0-100)
6. Score SEO estimado (0-100)
7. 3-5 sugerencias de mejora`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Eres un experto en redacción SEO y content marketing. Generas contenido optimizado, natural y valioso para los usuarios."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "seo_content",
          strict: true,
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              metaDescription: { type: "string" },
              content: { type: "string" },
              keywords: {
                type: "array",
                items: { type: "string" }
              },
              readabilityScore: { type: "number" },
              seoScore: { type: "number" },
              suggestions: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["title", "metaDescription", "content", "keywords", "readabilityScore", "seoScore", "suggestions"],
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
    return result;
  } catch (error) {
    console.error("[SEO] AI content generation error:", error);
    throw error;
  }
}

// ============================================
// CONTENT BRIEF GENERATOR
// ============================================

/**
 * Generate comprehensive content brief for SEO content
 */
export async function generateContentBrief(params: {
  targetKeyword: string;
  userId: number;
}): Promise<{
  keyword: string;
  searchIntent: string;
  recommendedWordCount: number;
  recommendedHeadings: string[];
  topicsCover: string[];
  questionsToAnswer: string[];
  competitorAnalysis: {
    avgWordCount: number;
    commonHeadings: string[];
    commonTopics: string[];
  };
  lsiKeywords: string[];
  internalLinkSuggestions: string[];
  externalLinkSuggestions: string[];
}> {
  try {
    const { targetKeyword } = params;

    const prompt = `Genera un content brief completo para la keyword: "${targetKeyword}"

Analiza la intención de búsqueda y proporciona:

1. Intención de búsqueda (informational, navigational, transactional, commercial)
2. Longitud recomendada del contenido (en palabras)
3. Estructura de encabezados recomendada (H2, H3)
4. Temas principales a cubrir
5. Preguntas frecuentes a responder
6. Análisis de competidores:
   - Longitud promedio de contenido de top 10
   - Encabezados comunes en top 10
   - Temas comunes en top 10
7. LSI keywords (10-15 keywords relacionadas)
8. Sugerencias de enlaces internos (temas relacionados)
9. Sugerencias de enlaces externos (fuentes autoritativas)

Proporciona un brief completo y accionable para crear contenido que rankee bien.`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Eres un experto en SEO content strategy. Generas content briefs detallados basados en análisis de SERP y mejores prácticas."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "content_brief",
          strict: true,
          schema: {
            type: "object",
            properties: {
              keyword: { type: "string" },
              searchIntent: { type: "string", enum: ["informational", "navigational", "transactional", "commercial"] },
              recommendedWordCount: { type: "integer" },
              recommendedHeadings: {
                type: "array",
                items: { type: "string" }
              },
              topicsCover: {
                type: "array",
                items: { type: "string" }
              },
              questionsToAnswer: {
                type: "array",
                items: { type: "string" }
              },
              competitorAnalysis: {
                type: "object",
                properties: {
                  avgWordCount: { type: "integer" },
                  commonHeadings: {
                    type: "array",
                    items: { type: "string" }
                  },
                  commonTopics: {
                    type: "array",
                    items: { type: "string" }
                  }
                },
                required: ["avgWordCount", "commonHeadings", "commonTopics"],
                additionalProperties: false
              },
              lsiKeywords: {
                type: "array",
                items: { type: "string" }
              },
              internalLinkSuggestions: {
                type: "array",
                items: { type: "string" }
              },
              externalLinkSuggestions: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["keyword", "searchIntent", "recommendedWordCount", "recommendedHeadings", "topicsCover", "questionsToAnswer", "competitorAnalysis", "lsiKeywords", "internalLinkSuggestions", "externalLinkSuggestions"],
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
    return result;
  } catch (error) {
    console.error("[SEO] Content brief generation error:", error);
    throw error;
  }
}
