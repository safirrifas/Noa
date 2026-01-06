import { describe, it, expect } from "vitest";
import { analyzeKeyword } from "./services/seo";

describe("SEO Analysis", () => {
  it("should analyze keyword with AI and return real data", async () => {
    const result = await analyzeKeyword("restaurantes en cordoba");
    
    console.log("SEO Analysis Result:", JSON.stringify(result, null, 2));
    
    expect(result.success).toBe(true);
    expect(result.keyword).toBe("restaurantes en cordoba");
    expect(result.searchVolume).toBeDefined();
    expect(result.searchVolume).toBeGreaterThan(0);
    expect(result.competition).toMatch(/^(low|medium|high)$/);
    expect(result.cpc).toBeDefined();
    expect(result.cpc).toBeGreaterThanOrEqual(0);
    expect(result.trend).toMatch(/^(rising|stable|falling)$/);
    expect(result.relatedKeywords).toBeDefined();
    expect(result.relatedKeywords!.length).toBeGreaterThan(0);
    expect(result.suggestions).toBeDefined();
    expect(result.suggestions!.length).toBeGreaterThan(0);
    expect(result.metrics).toBeDefined();
    expect(result.metrics!.difficulty).toBeGreaterThanOrEqual(0);
    expect(result.metrics!.difficulty).toBeLessThanOrEqual(100);
  }, 30000); // 30 second timeout for AI call
});
