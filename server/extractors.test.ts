import { describe, expect, it } from "vitest";
import { 
  extractFromText, 
  parseJSON, 
  parseYAML, 
  parseConfig,
  extractContent 
} from "./extractors";

describe("extractors", () => {
  describe("extractFromText", () => {
    it("should extract text from buffer", async () => {
      const buffer = Buffer.from("Hello, world!");
      const result = await extractFromText(buffer);

      expect(result.success).toBe(true);
      expect(result.text).toBe("Hello, world!");
      expect(result.metadata?.encoding).toBe("utf-8");
    });
  });

  describe("parseJSON", () => {
    it("should parse valid JSON", async () => {
      const json = '{"name": "test", "value": 123}';
      const result = await parseJSON(json);

      expect(result.success).toBe(true);
      expect(result.text).toContain("test");
      expect(result.metadata?.parsed).toEqual({ name: "test", value: 123 });
    });

    it("should handle invalid JSON", async () => {
      const json = '{invalid json}';
      const result = await parseJSON(json);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe("parseYAML", () => {
    it("should parse valid YAML", async () => {
      const yaml = `
name: test
value: 123
items:
  - one
  - two
`;
      const result = await parseYAML(yaml);

      expect(result.success).toBe(true);
      expect(result.text).toContain("test");
      expect(result.metadata?.parsed).toBeDefined();
    });
  });

  describe("parseConfig", () => {
    it("should parse .env file", async () => {
      const env = `
# Comment
API_KEY=secret123
PORT=3000
DEBUG=true
`;
      const result = await parseConfig(env, "env");

      expect(result.success).toBe(true);
      expect(result.metadata?.parsed).toHaveProperty("API_KEY", "secret123");
      expect(result.metadata?.parsed).toHaveProperty("PORT", "3000");
    });

    it("should parse .ini file", async () => {
      const ini = `
[database]
host=localhost
port=3306

[server]
port=8080
`;
      const result = await parseConfig(ini, "ini");

      expect(result.success).toBe(true);
      expect(result.metadata?.parsed).toHaveProperty("database");
      expect(result.metadata?.parsed).toHaveProperty("server");
    });
  });

  describe("extractContent", () => {
    it("should route to correct extractor for text", async () => {
      const result = await extractContent("test content", "text");

      expect(result.success).toBe(true);
      expect(result.text).toBe("test content");
    });

    it("should route to correct extractor for JSON", async () => {
      const json = '{"test": true}';
      const result = await extractContent(json, "json");

      expect(result.success).toBe(true);
      expect(result.metadata?.type).toBe("json");
    });

    it("should handle unsupported types", async () => {
      const result = await extractContent("test", "unsupported" as any);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });
});
