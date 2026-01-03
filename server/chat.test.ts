import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("chat router", () => {
  it("should send a message and get AI response", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const response = await caller.chat.send({
      message: "Hola, ¿qué puedes hacer?",
    });

    expect(response).toBeDefined();
    expect(response.message).toBeDefined();
    expect(typeof response.message).toBe("string");
    expect(response.message.length).toBeGreaterThan(0);
  }, 10000); // 10 second timeout for LLM API call

  it("should retrieve chat history", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Send a message first
    await caller.chat.send({
      message: "Test message for history",
    });

    // Get history
    const history = await caller.chat.history({ limit: 10 });

    expect(Array.isArray(history)).toBe(true);
    expect(history.length).toBeGreaterThan(0);
    
    // Should have both user and assistant messages
    const userMessages = history.filter(m => m.role === "user");
    const assistantMessages = history.filter(m => m.role === "assistant");
    
    expect(userMessages.length).toBeGreaterThan(0);
    expect(assistantMessages.length).toBeGreaterThan(0);
  });

  it("should send message with project context", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a project first
    const project = await caller.projects.create({
      name: "Test Chat Project",
      description: "For testing chat context",
      type: "mixed",
    });

    // Send message with project context
    const response = await caller.chat.send({
      message: "¿Qué proyecto estoy usando?",
      projectId: project.id,
    });

    expect(response).toBeDefined();
    expect(response.message).toBeDefined();

    // Get history for this project
    const history = await caller.chat.history({ 
      projectId: project.id,
      limit: 10 
    });

    expect(history.length).toBeGreaterThan(0);
    const projectMessages = history.filter(m => m.projectId === project.id);
    expect(projectMessages.length).toBeGreaterThan(0);
  }, 10000);
});
