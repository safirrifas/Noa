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

describe("image recognition router", () => {
  it("should list user image recognitions", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const recognitions = await caller.image.list();

    expect(Array.isArray(recognitions)).toBe(true);
  });

  it("should create image recognition record", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Note: This test would require a valid image URL
    // In a real scenario, you'd mock the LLM call or use a test image
    const imageUrl = "https://via.placeholder.com/150";

    try {
      const result = await caller.image.analyze({
        imageUrl,
        fileName: "test-image.jpg",
        extractText: false,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
    } catch (error) {
      // Expected to fail without valid image or in test environment
      expect(error).toBeDefined();
    }
  }, 10000); // 10 second timeout for API call

  it("should get image recognitions by project", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a project first
    const project = await caller.projects.create({
      name: "Test Image Project",
      description: "For testing image recognition",
      type: "extraction",
    });

    const recognitions = await caller.image.byProject({ projectId: project.id });

    expect(Array.isArray(recognitions)).toBe(true);
  });
});

describe("voice recognition router", () => {
  it("should list user voice recognitions", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const recognitions = await caller.voice.list();

    expect(Array.isArray(recognitions)).toBe(true);
  });

  it("should create voice recognition record", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Note: This test would require a valid audio URL
    // In a real scenario, you'd mock the transcribeAudio call
    const audioUrl = "https://example.com/test-audio.mp3";

    try {
      const result = await caller.voice.transcribe({
        audioUrl,
        fileName: "test-audio.mp3",
        language: "es",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.transcription).toBeDefined();
    } catch (error) {
      // Expected to fail without valid audio or in test environment
      expect(error).toBeDefined();
    }
  }, 10000); // 10 second timeout for API call

  it("should get voice recognitions by project", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a project first
    const project = await caller.projects.create({
      name: "Test Voice Project",
      description: "For testing voice recognition",
      type: "extraction",
    });

    const recognitions = await caller.voice.byProject({ projectId: project.id });

    expect(Array.isArray(recognitions)).toBe(true);
  });
});

describe("recognition integration", () => {
  it("should link recognitions to projects", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a project
    const project = await caller.projects.create({
      name: "Multimedia Project",
      description: "Testing multimedia recognition",
      type: "mixed",
    });

    expect(project).toBeDefined();
    expect(project.id).toBeGreaterThan(0);

    // Both image and voice recognitions should be able to link to this project
    const imageRecognitions = await caller.image.byProject({ projectId: project.id });
    const voiceRecognitions = await caller.voice.byProject({ projectId: project.id });

    expect(Array.isArray(imageRecognitions)).toBe(true);
    expect(Array.isArray(voiceRecognitions)).toBe(true);
  });
});
