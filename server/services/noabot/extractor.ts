/**
 * NoaBot Data Extractor - Extracción inteligente de datos con IA
 */

import { invokeLLM, type Message } from "../../_core/llm";
import * as cheerio from "cheerio";

export interface ExtractionSchema {
  name: string;
  description: string;
  fields: ExtractionField[];
}

export interface ExtractionField {
  name: string;
  type: "string" | "number" | "boolean" | "array" | "object" | "date" | "url" | "email" | "phone";
  description: string;
  required?: boolean;
  selector?: string; // CSS selector opcional
  pattern?: string; // Regex pattern opcional
  arrayItemSchema?: ExtractionField[]; // Para type: "array"
}

export interface ExtractedData {
  success: boolean;
  url: string;
  schema: string;
  data: Record<string, any>;
  confidence: number;
  extractedAt: Date;
  errors?: string[];
}

export class DataExtractor {
  /**
   * Extrae datos estructurados de HTML usando un schema definido
   */
  async extractWithSchema(
    html: string,
    url: string,
    schema: ExtractionSchema
  ): Promise<ExtractedData> {
    const $ = cheerio.load(html);
    const data: Record<string, any> = {};
    const errors: string[] = [];

    // Primero intentar extracción basada en selectores CSS
    for (const field of schema.fields) {
      if (field.selector) {
        const value = this.extractBySelector($, field);
        if (value !== null && value !== undefined) {
          data[field.name] = value;
        }
      }
    }

    // Luego usar IA para campos sin selector o no encontrados
    const missingFields = schema.fields.filter(
      (f) => !data[f.name] && f.required !== false
    );

    if (missingFields.length > 0) {
      const aiExtracted = await this.extractWithAI(html, url, schema, missingFields);
      Object.assign(data, aiExtracted.data);
      if (aiExtracted.errors) {
        errors.push(...aiExtracted.errors);
      }
    }

    // Calcular confianza
    const totalFields = schema.fields.filter((f) => f.required !== false).length;
    const extractedFields = Object.keys(data).length;
    const confidence = totalFields > 0 ? (extractedFields / totalFields) * 100 : 100;

    return {
      success: errors.length === 0,
      url,
      schema: schema.name,
      data,
      confidence,
      extractedAt: new Date(),
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Extracción automática sin schema - la IA determina qué extraer
   */
  async extractAutomatic(
    html: string,
    url: string,
    hint?: string
  ): Promise<ExtractedData> {
    const $ = cheerio.load(html);

    // Limpiar HTML para el modelo
    $("script, style, nav, footer, iframe, noscript").remove();
    const cleanHtml = $.html().substring(0, 15000);
    const title = $("title").text();

    const prompt = `Analiza esta página web y extrae todos los datos estructurados relevantes.

URL: ${url}
Título: ${title}
${hint ? `Contexto adicional: ${hint}` : ""}

HTML (truncado):
${cleanHtml}

Extrae la información más importante de esta página. Determina automáticamente qué tipo de contenido es (producto, artículo, empresa, persona, evento, etc.) y extrae los campos relevantes.

Responde en formato JSON con esta estructura:
{
  "contentType": "tipo de contenido detectado",
  "data": {
    // campos extraídos
  },
  "summary": "resumen breve del contenido"
}`;

    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "Eres un experto en extracción de datos web. Analiza HTML y extrae información estructurada de manera precisa.",
          },
          { role: "user", content: prompt },
        ] as Message[],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      const parsed = JSON.parse(typeof content === "string" ? content : "{}");

      return {
        success: true,
        url,
        schema: parsed.contentType || "auto",
        data: parsed.data || parsed,
        confidence: 85,
        extractedAt: new Date(),
      };
    } catch (error) {
      return {
        success: false,
        url,
        schema: "auto",
        data: {},
        confidence: 0,
        extractedAt: new Date(),
        errors: [error instanceof Error ? error.message : "AI extraction failed"],
      };
    }
  }

  /**
   * Extrae productos de e-commerce
   */
  async extractProducts(html: string, url: string): Promise<ExtractedData> {
    const productSchema: ExtractionSchema = {
      name: "products",
      description: "Lista de productos de e-commerce",
      fields: [
        { name: "products", type: "array", description: "Lista de productos", arrayItemSchema: [
          { name: "name", type: "string", description: "Nombre del producto" },
          { name: "price", type: "number", description: "Precio" },
          { name: "currency", type: "string", description: "Moneda" },
          { name: "description", type: "string", description: "Descripción" },
          { name: "image", type: "url", description: "URL de imagen" },
          { name: "url", type: "url", description: "URL del producto" },
          { name: "sku", type: "string", description: "SKU o código" },
          { name: "availability", type: "string", description: "Disponibilidad" },
          { name: "rating", type: "number", description: "Calificación" },
          { name: "reviews", type: "number", description: "Número de reseñas" },
        ]},
      ],
    };

    return this.extractWithSchema(html, url, productSchema);
  }

  /**
   * Extrae artículos/blog posts
   */
  async extractArticles(html: string, url: string): Promise<ExtractedData> {
    const articleSchema: ExtractionSchema = {
      name: "articles",
      description: "Artículos o posts de blog",
      fields: [
        { name: "articles", type: "array", description: "Lista de artículos", arrayItemSchema: [
          { name: "title", type: "string", description: "Título" },
          { name: "author", type: "string", description: "Autor" },
          { name: "date", type: "date", description: "Fecha de publicación" },
          { name: "excerpt", type: "string", description: "Extracto" },
          { name: "content", type: "string", description: "Contenido completo" },
          { name: "url", type: "url", description: "URL del artículo" },
          { name: "image", type: "url", description: "Imagen destacada" },
          { name: "category", type: "string", description: "Categoría" },
          { name: "tags", type: "array", description: "Etiquetas" },
        ]},
      ],
    };

    return this.extractWithSchema(html, url, articleSchema);
  }

  /**
   * Extrae información de contacto
   */
  async extractContactInfo(html: string, url: string): Promise<ExtractedData> {
    const contactSchema: ExtractionSchema = {
      name: "contact",
      description: "Información de contacto",
      fields: [
        { name: "companyName", type: "string", description: "Nombre de la empresa" },
        { name: "email", type: "email", description: "Email de contacto" },
        { name: "phone", type: "phone", description: "Teléfono" },
        { name: "address", type: "string", description: "Dirección" },
        { name: "city", type: "string", description: "Ciudad" },
        { name: "country", type: "string", description: "País" },
        { name: "postalCode", type: "string", description: "Código postal" },
        { name: "socialMedia", type: "object", description: "Redes sociales" },
        { name: "workingHours", type: "string", description: "Horario de atención" },
      ],
    };

    return this.extractWithSchema(html, url, contactSchema);
  }

  private extractBySelector(
    $: cheerio.CheerioAPI,
    field: ExtractionField
  ): any {
    if (!field.selector) return null;

    const elements = $(field.selector);
    if (elements.length === 0) return null;

    if (field.type === "array") {
      const items: any[] = [];
      elements.each((_, el) => {
        items.push($(el).text().trim());
      });
      return items;
    }

    const text = elements.first().text().trim();
    const href = elements.first().attr("href");
    const src = elements.first().attr("src");

    switch (field.type) {
      case "number":
        const num = parseFloat(text.replace(/[^0-9.-]/g, ""));
        return isNaN(num) ? null : num;
      case "boolean":
        return ["true", "yes", "1", "sí"].includes(text.toLowerCase());
      case "url":
        return href || src || (text.startsWith("http") ? text : null);
      case "email":
        const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
        return emailMatch ? emailMatch[0] : null;
      case "phone":
        const phoneMatch = text.match(/[\d\s+()-]{8,}/);
        return phoneMatch ? phoneMatch[0].trim() : null;
      default:
        return text || null;
    }
  }

  private async extractWithAI(
    html: string,
    url: string,
    schema: ExtractionSchema,
    fields: ExtractionField[]
  ): Promise<{ data: Record<string, any>; errors?: string[] }> {
    const $ = cheerio.load(html);
    $("script, style, nav, footer, iframe").remove();
    const cleanHtml = $.html().substring(0, 20000);

    const fieldsDescription = fields
      .map((f) => `- ${f.name} (${f.type}): ${f.description}`)
      .join("\n");

    const prompt = `Extrae los siguientes campos de esta página web:

URL: ${url}
Schema: ${schema.name} - ${schema.description}

Campos a extraer:
${fieldsDescription}

HTML (truncado):
${cleanHtml}

Responde SOLO con un objeto JSON con los campos solicitados. Si no encuentras un campo, omítelo.`;

    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "Eres un experto en extracción de datos. Extrae exactamente los campos solicitados del HTML.",
          },
          { role: "user", content: prompt },
        ] as Message[],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      const data = JSON.parse(typeof content === "string" ? content : "{}");

      return { data };
    } catch (error) {
      return {
        data: {},
        errors: [error instanceof Error ? error.message : "AI extraction failed"],
      };
    }
  }
}
