import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const findManyMock = vi.hoisted(() => vi.fn());
const insertReturnMock = vi.hoisted(() => vi.fn());
const insertMock = vi.hoisted(() => vi.fn(() => ({ values: vi.fn(() => ({ returning: insertReturnMock })) })));

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn().mockResolvedValue([{ id: 1 }]),
        })),
      })),
    })),
    query: {
      comments: {
        findMany: findManyMock,
        findFirst: vi.fn(),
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
  return new Request("http://test/api/tickets/1/comments", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("ticket comments route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthMock.mockResolvedValue({
      ok: true,
      user: {
        id: 7,
        name: "Agent",
        email: "agent@example.com",
        role: "agent",
        tenantId: 1,
        tenantName: "Tenant",
      },
      tenantId: 1,
    });
  });

  it("returns comments for the ticket", async () => {
    findManyMock.mockResolvedValue([{ id: 1, body: "Hello", isResolutionNote: false, createdAt: new Date(), author: null }]);

    const response = await GET(new Request("http://test/api/tickets/1/comments"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([
      expect.objectContaining({ id: 1, body: "Hello" }),
    ]);
  });

  it("creates a comment", async () => {
    insertReturnMock.mockResolvedValue([
      {
        id: 5,
        ticketId: 1,
        body: "Resolved",
        isResolutionNote: true,
        createdAt: new Date(),
      },
    ]);

    const response = await POST(
      createJsonRequest({ body: "Resolved", isResolutionNote: true }),
      { params: Promise.resolve({ id: "1" }) },
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({ id: 5, body: "Resolved", isResolutionNote: true }),
    );
  });
});