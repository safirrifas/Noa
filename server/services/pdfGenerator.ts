/**
 * PDF Generation Service for SEO Reports
 * Uses jsPDF for client-side PDF generation
 */

export interface SeoReportData {
  keyword: string;
  searchVolume?: number;
  competition?: string;
  cpc?: number;
  trend?: string;
  ranking?: number;
  trendData?: Array<{ date: string; value: number }>;
  relatedKeywords?: string[];
  suggestions?: string[];
  metrics?: {
    difficulty: number;
    opportunity: number;
    intent: string;
  };
  generatedAt: string;
}

/**
 * Generate SEO report PDF
 * This function prepares the data structure for client-side PDF generation
 * The actual PDF generation happens on the client using jsPDF
 */
export function prepareSeoReportData(analysis: any): SeoReportData {
  return {
    keyword: analysis.keyword,
    searchVolume: analysis.searchVolume,
    competition: analysis.competition,
    cpc: analysis.cpc,
    trend: analysis.trend,
    ranking: analysis.ranking,
    trendData: analysis.trendData,
    relatedKeywords: analysis.relatedKeywords,
    suggestions: analysis.suggestions,
    metrics: analysis.metrics,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Format report data for display
 */
export function formatReportData(data: SeoReportData): string {
  const lines: string[] = [];
  
  lines.push(`REPORTE DE ANÁLISIS SEO`);
  lines.push(`Palabra Clave: ${data.keyword}`);
  lines.push(`Generado: ${new Date(data.generatedAt).toLocaleString('es')}`);
  lines.push('');
  lines.push('MÉTRICAS PRINCIPALES');
  lines.push(`- Volumen de Búsqueda: ${data.searchVolume?.toLocaleString() || 'N/A'} búsquedas/mes`);
  lines.push(`- Competencia: ${data.competition || 'N/A'}`);
  lines.push(`- CPC Estimado: $${data.cpc ? (data.cpc / 100).toFixed(2) : 'N/A'}`);
  lines.push(`- Tendencia: ${data.trend || 'N/A'}`);
  if (data.ranking) {
    lines.push(`- Ranking Actual: Posición ${data.ranking}`);
  }
  
  if (data.metrics) {
    lines.push('');
    lines.push('MÉTRICAS AVANZADAS');
    lines.push(`- Dificultad: ${data.metrics.difficulty}/100`);
    lines.push(`- Oportunidad: ${data.metrics.opportunity}/100`);
    lines.push(`- Intención de Búsqueda: ${data.metrics.intent}`);
  }
  
  if (data.relatedKeywords && data.relatedKeywords.length > 0) {
    lines.push('');
    lines.push('PALABRAS CLAVE RELACIONADAS');
    data.relatedKeywords.forEach((kw, i) => {
      lines.push(`${i + 1}. ${kw}`);
    });
  }
  
  if (data.suggestions && data.suggestions.length > 0) {
    lines.push('');
    lines.push('RECOMENDACIONES');
    data.suggestions.forEach((suggestion, i) => {
      lines.push(`${i + 1}. ${suggestion}`);
    });
  }
  
  if (data.trendData && data.trendData.length > 0) {
    lines.push('');
    lines.push('DATOS DE TENDENCIA (12 MESES)');
    data.trendData.forEach(point => {
      const date = new Date(point.date);
      lines.push(`${date.toLocaleDateString('es', { month: 'short', year: 'numeric' })}: ${point.value}`);
    });
  }
  
  return lines.join('\n');
}
