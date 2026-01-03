import axios from "axios";
import * as cheerio from "cheerio";

export interface WordPressCredentials {
  url: string;
  username: string;
  applicationPassword: string; // WordPress Application Password
}

export interface PrestaShopCredentials {
  url: string;
  apiKey: string;
}

export interface WordPressPost {
  id?: number;
  title: string;
  content: string;
  status: "publish" | "draft" | "pending";
  categories?: number[];
  tags?: number[];
}

export interface PrestaShopProduct {
  id?: number;
  name: string;
  description: string;
  price: number;
  quantity: number;
  active: boolean;
}

/**
 * Cliente para WordPress REST API
 */
export class WordPressClient {
  private baseUrl: string;
  private auth: string;

  constructor(credentials: WordPressCredentials) {
    this.baseUrl = credentials.url.replace(/\/$/, "") + "/wp-json/wp/v2";
    this.auth = Buffer.from(
      `${credentials.username}:${credentials.applicationPassword}`
    ).toString("base64");
  }

  /**
   * Obtiene posts de WordPress
   */
  async getPosts(params?: { per_page?: number; page?: number }): Promise<any[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/posts`, {
        headers: {
          Authorization: `Basic ${this.auth}`,
        },
        params,
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error obteniendo posts: ${error.message}`);
    }
  }

  /**
   * Crea un nuevo post en WordPress
   */
  async createPost(post: WordPressPost): Promise<any> {
    try {
      const response = await axios.post(`${this.baseUrl}/posts`, post, {
        headers: {
          Authorization: `Basic ${this.auth}`,
          "Content-Type": "application/json",
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error creando post: ${error.message}`);
    }
  }

  /**
   * Actualiza un post existente
   */
  async updatePost(id: number, post: Partial<WordPressPost>): Promise<any> {
    try {
      const response = await axios.put(`${this.baseUrl}/posts/${id}`, post, {
        headers: {
          Authorization: `Basic ${this.auth}`,
          "Content-Type": "application/json",
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error actualizando post: ${error.message}`);
    }
  }

  /**
   * Elimina un post
   */
  async deletePost(id: number): Promise<any> {
    try {
      const response = await axios.delete(`${this.baseUrl}/posts/${id}`, {
        headers: {
          Authorization: `Basic ${this.auth}`,
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error eliminando post: ${error.message}`);
    }
  }

  /**
   * Obtiene información del sitio
   */
  async getSiteInfo(): Promise<any> {
    try {
      const response = await axios.get(this.baseUrl.replace("/wp/v2", ""), {
        headers: {
          Authorization: `Basic ${this.auth}`,
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error obteniendo información del sitio: ${error.message}`);
    }
  }
}

/**
 * Cliente para PrestaShop Web Service API
 */
export class PrestaShopClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(credentials: PrestaShopCredentials) {
    this.baseUrl = credentials.url.replace(/\/$/, "") + "/api";
    this.apiKey = credentials.apiKey;
  }

  /**
   * Obtiene productos de PrestaShop
   */
  async getProducts(params?: { limit?: number; offset?: number }): Promise<any[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/products`, {
        auth: {
          username: this.apiKey,
          password: "",
        },
        params: {
          output_format: "JSON",
          display: "full",
          ...params,
        },
      });
      return response.data.products || [];
    } catch (error: any) {
      throw new Error(`Error obteniendo productos: ${error.message}`);
    }
  }

  /**
   * Crea un nuevo producto
   */
  async createProduct(product: PrestaShopProduct): Promise<any> {
    try {
      const xml = this.buildProductXML(product);
      const response = await axios.post(`${this.baseUrl}/products`, xml, {
        auth: {
          username: this.apiKey,
          password: "",
        },
        headers: {
          "Content-Type": "application/xml",
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error creando producto: ${error.message}`);
    }
  }

  /**
   * Actualiza un producto existente
   */
  async updateProduct(id: number, product: Partial<PrestaShopProduct>): Promise<any> {
    try {
      // First get the existing product
      const existing = await this.getProduct(id);
      const updated = { ...existing, ...product };
      const xml = this.buildProductXML(updated);
      
      const response = await axios.put(`${this.baseUrl}/products/${id}`, xml, {
        auth: {
          username: this.apiKey,
          password: "",
        },
        headers: {
          "Content-Type": "application/xml",
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error actualizando producto: ${error.message}`);
    }
  }

  /**
   * Obtiene un producto por ID
   */
  async getProduct(id: number): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/products/${id}`, {
        auth: {
          username: this.apiKey,
          password: "",
        },
        params: {
          output_format: "JSON",
        },
      });
      return response.data.product;
    } catch (error: any) {
      throw new Error(`Error obteniendo producto: ${error.message}`);
    }
  }

  /**
   * Elimina un producto
   */
  async deleteProduct(id: number): Promise<any> {
    try {
      const response = await axios.delete(`${this.baseUrl}/products/${id}`, {
        auth: {
          username: this.apiKey,
          password: "",
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Error eliminando producto: ${error.message}`);
    }
  }

  /**
   * Construye XML para producto de PrestaShop
   */
  private buildProductXML(product: PrestaShopProduct): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <product>
    ${product.id ? `<id>${product.id}</id>` : ""}
    <name><language id="1">${product.name}</language></name>
    <description><language id="1">${product.description}</language></description>
    <price>${product.price}</price>
    <quantity>${product.quantity}</quantity>
    <active>${product.active ? 1 : 0}</active>
  </product>
</prestashop>`;
  }
}

/**
 * Scraper genérico para páginas web
 */
export class WebScraper {
  /**
   * Extrae contenido de una URL
   */
  async scrape(url: string, selectors?: Record<string, string>): Promise<Record<string, any>> {
    try {
      const response = await axios.get(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });

      const $ = cheerio.load(response.data);
      const result: Record<string, any> = {
        title: $("title").text(),
        url,
      };

      if (selectors) {
        for (const [key, selector] of Object.entries(selectors)) {
          const elements = $(selector);
          if (elements.length > 1) {
            result[key] = elements.map((_, el) => $(el).text().trim()).get();
          } else {
            result[key] = elements.text().trim();
          }
        }
      } else {
        // Extract common elements
        result.headings = $("h1, h2, h3").map((_, el) => $(el).text().trim()).get();
        result.paragraphs = $("p").map((_, el) => $(el).text().trim()).get();
        result.links = $("a[href]").map((_, el) => ({
          text: $(el).text().trim(),
          href: $(el).attr("href"),
        })).get();
      }

      return result;
    } catch (error: any) {
      throw new Error(`Error scraping URL: ${error.message}`);
    }
  }
}
