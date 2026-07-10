import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const findManyMock = vi.hoisted(() => vi.fn());
const insertMock = vi.hoisted(() => vi.fn());

vi.mock("@/db", () => ({
  db: {
    query: {
      agents: {
        findMany: findManyMock,
      },
    },
    insert: insertMock,
  },
}));

vi.mock("@/lib/services/auth", () => ({
  requireAuth: requireAuthMock,
}));

const { GET, POST } = await import("./route");

function createJsonRequest(body: unknown) {
  return new Request("http://test/api/agents", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("agents collection route", () => {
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

  it("returns the tenant agents", async () => {
    findManyMock.mockResolvedValue([
      {
        id: 1,
        name: "A",
        email: "a@example.com",
        role: "agent",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const response = await GET(new Request("http://test/api/agents"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([
      expect.objectContaining({
        id: 1,
        name: "A",
        email: "a@example.com",
      }),
    ]);
  });

  it("creates an agent", async () => {
    insertMock.mockReturnValue({
      values: vi.fn(() => ({
        returning: vi.fn().mockResolvedValue([
          {
            id: 9,
            name: "New Agent",
            email: "new@example.com",
            role: "agent",
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            updatedAt: new Date("2026-01-01T00:00:00.000Z"),
          },
        ]),
      })),
    });

    const response = await POST(
      createJsonRequest({ name: "New Agent", email: "new@example.com" }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({ id: 9, name: "New Agent" }),
    );
  });
});