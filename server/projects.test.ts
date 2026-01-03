import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "user" | "admin" = "user"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role,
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

describe("projects router", () => {
  it("should create a new project", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const project = await caller.projects.create({
      name: "Test Project",
      description: "Test description",
      type: "mixed",
    });

    expect(project).toBeDefined();
    expect(project.name).toBe("Test Project");
    expect(project.description).toBe("Test description");
    expect(project.type).toBe("mixed");
    expect(project.userId).toBe(ctx.user!.id);
    expect(project.status).toBe("active");
  });

  it("should list user projects", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a test project first
    await caller.projects.create({
      name: "Test Project List",
      description: "Test",
      type: "extraction",
    });

    const projects = await caller.projects.list();

    expect(Array.isArray(projects)).toBe(true);
    expect(projects.length).toBeGreaterThan(0);
  });

  it("should get project by id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.projects.create({
      name: "Test Get Project",
      description: "Test",
      type: "generation",
    });

    const project = await caller.projects.getById({ id: created.id });

    expect(project).toBeDefined();
    expect(project.id).toBe(created.id);
    expect(project.name).toBe("Test Get Project");
  });

  it("should update project", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.projects.create({
      name: "Test Update",
      description: "Original",
      type: "mixed",
    });

    await caller.projects.update({
      id: created.id,
      name: "Updated Name",
      description: "Updated description",
      status: "completed",
    });

    const updated = await caller.projects.getById({ id: created.id });

    expect(updated.name).toBe("Updated Name");
    expect(updated.description).toBe("Updated description");
    expect(updated.status).toBe("completed");
  });

  it("should delete project", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.projects.create({
      name: "Test Delete",
      description: "To be deleted",
      type: "extraction",
    });

    const result = await caller.projects.delete({ id: created.id });

    expect(result.success).toBe(true);

    // Verify it's deleted
    await expect(caller.projects.getById({ id: created.id })).rejects.toThrow();
  });

  it("should create project version", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const project = await caller.projects.create({
      name: "Test Versions",
      description: "Test",
      type: "mixed",
    });

    const version = await caller.projects.createVersion({
      projectId: project.id,
      versionNumber: 1,
      changes: "Initial version",
      snapshot: { data: "test" },
    });

    expect(version).toBeDefined();
    expect(version.projectId).toBe(project.id);
    expect(version.versionNumber).toBe(1);
    expect(version.changes).toBe("Initial version");
  });
});
