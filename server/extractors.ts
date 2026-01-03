/**
 * Document extraction utilities
 * Supports PDF, Word, TXT, JSON, YAML, XML, and web scraping
 */

import * as pdfParse from "pdf-parse";
import mammoth from "mammoth";
import * as cheerio from "cheerio";
import yaml from "js-yaml";

export type ExtractionResult = {
  text: string;
  metadata?: Record<string, unknown>;
  success: boolean;
  error?: string;
};

/**
 * Extract text from PDF file
 */
export async function extractFromPDF(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const data = await (pdfParse as any).default(buffer);
    
    return {
      text: data.text,
      metadata: {
        pages: data.numpages,
        info: data.info,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: "",
      success: false,
      error: error instanceof Error ? error.message : "Error al procesar PDF",
    };
  }
}

/**
 * Extract text from Word document (.docx)
 */
export async function extractFromWord(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    
    return {
      text: result.value,
      metadata: {
        messages: result.messages,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: "",
      success: false,
      error: error instanceof Error ? error.message : "Error al procesar Word",
    };
  }
}

/**
 * Extract text from plain text file
 */
export async function extractFromText(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const text = buffer.toString("utf-8");
    
    return {
      text,
      metadata: {
        encoding: "utf-8",
        size: buffer.length,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: "",
      success: false,
      error: error instanceof Error ? error.message : "Error al leer archivo de texto",
    };
  }
}

/**
 * Parse JSON content
 */
export async function parseJSON(content: string): Promise<ExtractionResult> {
  try {
    const parsed = JSON.parse(content);
    const text = JSON.stringify(parsed, null, 2);
    
    return {
      text,
      metadata: {
        type: "json",
        parsed,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: content,
      success: false,
      error: error instanceof Error ? error.message : "Error al parsear JSON",
    };
  }
}

/**
 * Parse YAML content
 */
export async function parseYAML(content: string): Promise<ExtractionResult> {
  try {
    const parsed = yaml.load(content);
    const text = yaml.dump(parsed);
    
    return {
      text,
      metadata: {
        type: "yaml",
        parsed,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: content,
      success: false,
      error: error instanceof Error ? error.message : "Error al parsear YAML",
    };
  }
}

/**
 * Parse XML content
 */
export async function parseXML(content: string): Promise<ExtractionResult> {
  try {
    const $ = cheerio.load(content, { xmlMode: true });
    const text = $.text();
    
    return {
      text,
      metadata: {
        type: "xml",
        rootTag: $("*").first().prop("tagName"),
      },
      success: true,
    };
  } catch (error) {
    return {
      text: content,
      success: false,
      error: error instanceof Error ? error.message : "Error al parsear XML",
    };
  }
}

/**
 * Extract configuration from common config files
 */
export async function parseConfig(content: string, fileType: string): Promise<ExtractionResult> {
  try {
    let parsed: unknown;
    let text: string;

    switch (fileType.toLowerCase()) {
      case "json":
        return parseJSON(content);
      
      case "yaml":
      case "yml":
        return parseYAML(content);
      
      case "xml":
        return parseXML(content);
      
      case "env":
        // Parse .env file
        const envVars: Record<string, string> = {};
        content.split("\n").forEach(line => {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith("#")) {
            const [key, ...valueParts] = trimmed.split("=");
            if (key) {
              envVars[key.trim()] = valueParts.join("=").trim();
            }
          }
        });
        parsed = envVars;
        text = JSON.stringify(envVars, null, 2);
        break;
      
      case "ini":
        // Parse .ini file
        const iniData: Record<string, Record<string, string>> = {};
        let currentSection = "default";
        content.split("\n").forEach(line => {
          const trimmed = line.trim();
          if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            currentSection = trimmed.slice(1, -1);
            iniData[currentSection] = {};
          } else if (trimmed && !trimmed.startsWith(";") && !trimmed.startsWith("#")) {
            const [key, ...valueParts] = trimmed.split("=");
            if (key) {
              if (!iniData[currentSection]) {
                iniData[currentSection] = {};
              }
              iniData[currentSection][key.trim()] = valueParts.join("=").trim();
            }
          }
        });
        parsed = iniData;
        text = JSON.stringify(iniData, null, 2);
        break;
      
      default:
        return {
          text: content,
          success: true,
          metadata: {
            type: fileType,
            note: "Formato no reconocido, devolviendo contenido original",
          },
        };
    }

    return {
      text,
      metadata: {
        type: fileType,
        parsed,
      },
      success: true,
    };
  } catch (error) {
    return {
      text: content,
      success: false,
      error: error instanceof Error ? error.message : "Error al parsear configuración",
    };
  }
}

/**
 * Web scraping - extract text and links from HTML
 */
export async function scrapeWebPage(url: string): Promise<ExtractionResult> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove script and style tags
    $("script, style").remove();

    // Extract text
    const text = $("body").text().trim().replace(/\s+/g, " ");

    // Extract links
    const links: string[] = [];
    $("a[href]").each((_, elem) => {
      const href = $(elem).attr("href");
      if (href) {
        try {
          const absoluteUrl = new URL(href, url).href;
          links.push(absoluteUrl);
        } catch {
          // Invalid URL, skip
        }
      }
    });

    // Extract headings
    const headings: string[] = [];
    $("h1, h2, h3, h4, h5, h6").each((_, elem) => {
      headings.push($(elem).text().trim());
    });

    return {
      text,
      metadata: {
        url,
        title: $("title").text(),
        links: links.slice(0, 50), // Limit to 50 links
        headings: headings.slice(0, 20), // Limit to 20 headings
      },
      success: true,
    };
  } catch (error) {
    return {
      text: "",
      success: false,
      error: error instanceof Error ? error.message : "Error al hacer scraping",
    };
  }
}

/**
 * Main extraction function that routes to appropriate extractor
 */
export async function extractContent(
  input: Buffer | string,
  type: "pdf" | "word" | "text" | "json" | "yaml" | "xml" | "config" | "web",
  options?: { fileType?: string; url?: string }
): Promise<ExtractionResult> {
  try {
    switch (type) {
      case "pdf":
        if (Buffer.isBuffer(input)) {
          return extractFromPDF(input);
        }
        throw new Error("PDF extraction requires a Buffer");

      case "word":
        if (Buffer.isBuffer(input)) {
          return extractFromWord(input);
        }
        throw new Error("Word extraction requires a Buffer");

      case "text":
        if (Buffer.isBuffer(input)) {
          return extractFromText(input);
        }
        return { text: input as string, success: true };

      case "json":
        const jsonContent = Buffer.isBuffer(input) ? input.toString("utf-8") : input;
        return parseJSON(jsonContent);

      case "yaml":
        const yamlContent = Buffer.isBuffer(input) ? input.toString("utf-8") : input;
        return parseYAML(yamlContent);

      case "xml":
        const xmlContent = Buffer.isBuffer(input) ? input.toString("utf-8") : input;
        return parseXML(xmlContent);

      case "config":
        const configContent = Buffer.isBuffer(input) ? input.toString("utf-8") : input;
        return parseConfig(configContent, options?.fileType || "unknown");

      case "web":
        if (options?.url) {
          return scrapeWebPage(options.url);
        }
        throw new Error("Web scraping requires a URL");

      default:
        throw new Error(`Unsupported extraction type: ${type}`);
    }
  } catch (error) {
    return {
      text: "",
      success: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    };
  }
}
