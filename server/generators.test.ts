import { describe, expect, it } from "vitest";
import {
  generateEnvFile,
  generateReactConfig,
  generateVueConfig,
  generateServerConfig,
  generatePythonCode,
  generateJavaScriptCode,
  generateRESTAPI,
} from "./generators";

describe("generators", () => {
  describe("generateEnvFile", () => {
    it("should generate .env file from variables", () => {
      const variables = {
        API_KEY: "secret123",
        PORT: "3000",
        DEBUG: "true",
      };

      const result = generateEnvFile(variables);

      expect(result.success).toBe(true);
      expect(result.fileName).toBe(".env");
      expect(result.content).toContain("API_KEY=secret123");
      expect(result.content).toContain("PORT=3000");
      expect(result.content).toContain("DEBUG=true");
    });

    it("should handle values with spaces", () => {
      const variables = {
        MESSAGE: "Hello World",
      };

      const result = generateEnvFile(variables);

      expect(result.success).toBe(true);
      expect(result.content).toContain('MESSAGE="Hello World"');
    });
  });

  describe("generateReactConfig", () => {
    it("should generate React vite config", () => {
      const result = generateReactConfig({
        port: 5173,
      });

      expect(result.success).toBe(true);
      expect(result.fileName).toBe("vite.config.ts");
      expect(result.content).toContain("@vitejs/plugin-react");
      expect(result.content).toContain("port: 5173");
    });

    it("should include proxy configuration", () => {
      const result = generateReactConfig({
        port: 3000,
        proxy: {
          "/api": "http://localhost:5000",
        },
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("proxy");
      expect(result.content).toContain("/api");
    });
  });

  describe("generateVueConfig", () => {
    it("should generate Vue vite config", () => {
      const result = generateVueConfig({
        port: 5173,
      });

      expect(result.success).toBe(true);
      expect(result.fileName).toBe("vite.config.ts");
      expect(result.content).toContain("@vitejs/plugin-vue");
      expect(result.content).toContain("port: 5173");
    });
  });

  describe("generateServerConfig", () => {
    it("should generate Express server config", () => {
      const result = generateServerConfig({
        port: 5000,
        cors: true,
      });

      expect(result.success).toBe(true);
      expect(result.fileName).toBe("server.ts");
      expect(result.content).toContain("express");
      expect(result.content).toContain("cors");
      expect(result.content).toContain("5000");
    });

    it("should include database config", () => {
      const result = generateServerConfig({
        port: 5000,
        database: "mysql",
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("database");
      expect(result.content).toContain("3306");
    });
  });

  describe("generatePythonCode", () => {
    it("should generate Python script", () => {
      const result = generatePythonCode({
        type: "script",
        name: "MyScript",
        description: "Test script",
      });

      expect(result.success).toBe(true);
      expect(result.language).toBe("python");
      expect(result.content).toContain("def main()");
      expect(result.content).toContain("MyScript");
    });

    it("should generate Python class", () => {
      const result = generatePythonCode({
        type: "class",
        name: "MyClass",
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("class MyClass");
      expect(result.content).toContain("def __init__");
    });

    it("should generate Python API", () => {
      const result = generatePythonCode({
        type: "api",
        name: "MyAPI",
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("Flask");
      expect(result.content).toContain("@app.route");
    });
  });

  describe("generateJavaScriptCode", () => {
    it("should generate JavaScript function", () => {
      const result = generateJavaScriptCode({
        type: "function",
        name: "myFunction",
        typescript: false,
      });

      expect(result.success).toBe(true);
      expect(result.language).toBe("javascript");
      expect(result.content).toContain("export function myFunction");
    });

    it("should generate TypeScript function", () => {
      const result = generateJavaScriptCode({
        type: "function",
        name: "myFunction",
        typescript: true,
      });

      expect(result.success).toBe(true);
      expect(result.language).toBe("typescript");
      expect(result.content).toContain("export function myFunction");
      expect(result.content).toContain(": unknown");
    });

    it("should generate React component", () => {
      const result = generateJavaScriptCode({
        type: "component",
        name: "MyComponent",
        typescript: true,
        framework: "react",
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("MyComponent");
      expect(result.content).toContain("FC");
      expect(result.fileName).toContain(".tsx");
    });

    it("should generate Vue component", () => {
      const result = generateJavaScriptCode({
        type: "component",
        name: "MyComponent",
        typescript: true,
        framework: "vue",
      });

      expect(result.success).toBe(true);
      expect(result.content).toContain("<template>");
      expect(result.content).toContain("defineComponent");
    });
  });

  describe("generateRESTAPI", () => {
    it("should generate REST API with endpoints", () => {
      const result = generateRESTAPI({
        name: "Users",
        endpoints: [
          { method: "GET", path: "/users", description: "Get all users" },
          { method: "POST", path: "/users", description: "Create user" },
          { method: "GET", path: "/users/:id", description: "Get user by ID" },
        ],
        typescript: true,
      });

      expect(result.success).toBe(true);
      expect(result.language).toBe("typescript");
      expect(result.content).toContain("router.get('/users'");
      expect(result.content).toContain("router.post('/users'");
      expect(result.content).toContain("router.get('/users/:id'");
    });
  });
});
