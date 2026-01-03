import { invokeLLM } from "./_core/llm";

export interface SentimentResult {
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  confidence: number; // 0-100
  emotions: {
    joy?: number;
    sadness?: number;
    anger?: number;
    fear?: number;
    surprise?: number;
    disgust?: number;
  };
  keywords: string[];
  summary: string;
}

/**
 * Analiza el sentimiento de un texto usando IA
 */
export async function analyzeSentiment(text: string): Promise<SentimentResult> {
  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: `Eres un experto en análisis de sentimientos. Analiza el texto proporcionado y devuelve un análisis detallado en formato JSON.
        
El JSON debe tener esta estructura exacta:
{
  "sentiment": "positive" | "negative" | "neutral" | "mixed",
  "confidence": número entre 0-100,
  "emotions": {
    "joy": número entre 0-1 (opcional),
    "sadness": número entre 0-1 (opcional),
    "anger": número entre 0-1 (opcional),
    "fear": número entre 0-1 (opcional),
    "surprise": número entre 0-1 (opcional),
    "disgust": número entre 0-1 (opcional)
  },
  "keywords": ["palabra1", "palabra2", ...],
  "summary": "resumen breve del análisis"
}`
      },
      {
        role: "user",
        content: `Analiza el sentimiento de este texto:\n\n${text}`
      }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "sentiment_analysis",
        strict: true,
        schema: {
          type: "object",
          properties: {
            sentiment: {
              type: "string",
              enum: ["positive", "negative", "neutral", "mixed"],
              description: "El sentimiento general del texto"
            },
            confidence: {
              type: "number",
              description: "Nivel de confianza del análisis (0-100)"
            },
            emotions: {
              type: "object",
              properties: {
                joy: { type: "number", description: "Nivel de alegría (0-1)" },
                sadness: { type: "number", description: "Nivel de tristeza (0-1)" },
                anger: { type: "number", description: "Nivel de enojo (0-1)" },
                fear: { type: "number", description: "Nivel de miedo (0-1)" },
                surprise: { type: "number", description: "Nivel de sorpresa (0-1)" },
                disgust: { type: "number", description: "Nivel de disgusto (0-1)" }
              },
              required: [],
              additionalProperties: false,
              description: "Emociones detectadas en el texto"
            },
            keywords: {
              type: "array",
              items: { type: "string" },
              description: "Palabras clave relevantes"
            },
            summary: {
              type: "string",
              description: "Resumen breve del análisis"
            }
          },
          required: ["sentiment", "confidence", "emotions", "keywords", "summary"],
          additionalProperties: false
        }
      }
    }
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No se recibió respuesta del análisis de sentimientos");
  }

  const contentStr = typeof content === "string" ? content : JSON.stringify(content);
  const result = JSON.parse(contentStr) as SentimentResult;
  return result;
}

/**
 * Analiza múltiples textos en lote
 */
export async function analyzeSentimentBatch(texts: string[]): Promise<SentimentResult[]> {
  const results: SentimentResult[] = [];
  
  for (const text of texts) {
    try {
      const result = await analyzeSentiment(text);
      results.push(result);
    } catch (error) {
      console.error("Error analyzing sentiment:", error);
      // Return a default result on error
      results.push({
        sentiment: "neutral",
        confidence: 0,
        emotions: {},
        keywords: [],
        summary: "Error en el análisis"
      });
    }
  }
  
  return results;
}
