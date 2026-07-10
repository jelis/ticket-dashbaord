import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const findFirstMock = vi.hoisted(() => vi.fn());
const updateReturnMock = vi.hoisted(() => vi.fn());
const updateWhereMock = vi.hoisted(() => vi.fn(() => ({ returning: updateReturnMock })));
const updateSetMock = vi.hoisted(() => vi.fn(() => ({ where: updateWhereMock })));
const updateMock = vi.hoisted(() => vi.fn(() => ({ set: updateSetMock })));
const deleteReturnMock = vi.hoisted(() => vi.fn());
const deleteWhereMock = vi.hoisted(() => vi.fn(() => ({ returning: deleteReturnMock })));
const deleteMock = vi.hoisted(() => vi.fn(() => ({ where: deleteWhereMock })));

vi.mock("@/db", () => ({
  db: {
    query: {
      agents: {
        findFirst: findFirstMock,
      },
    },
    update: updateMock,
    delete: deleteMock,
  },
}));

vi.mock("@/lib/services/auth", () => ({
  requireAuth: requireAuthMock,
}));

const { GET, PUT, DELETE } = await import("./route");

function createJsonRequest(body: unknown) {
  return new Request("http://test/api/agents/1", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("agent detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthMock.mockResolvedValue({
      ok: true,
      user: {
        id: 1,
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
        tenantId: 1,
        tenantName: "Tenant",
      },
      tenantId: 1,
    });
  });

  it("returns the agent detail", async () => {
    findFirstMock.mockResolvedValue({
      id: 1,
      name: "Agent",
      email: "agent@example.com",
      role: "agent",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await GET(new Request("http://test/api/agents/1"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        id: 1,
        name: "Agent",
        email: "agent@example.com",
      }),
    );
  });

  it("updates an agent", async () => {
    updateReturnMock.mockResolvedValue([
      {
        id: 1,
        name: "Updated",
        email: "updated@example.com",
        role: "agent",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const response = await PUT(createJsonRequest({ name: "Updated" }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        id: 1,
        name: "Updated",
        email: "updated@example.com",
      }),
    );
  });

  it("deletes an agent", async () => {
    deleteReturnMock.mockResolvedValue([{ id: 1 }]);

    const response = await DELETE(new Request("http://test/api/agents/1"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(204);
  });
});