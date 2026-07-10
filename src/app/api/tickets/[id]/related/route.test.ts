import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const findRelatedTicketsMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/services/auth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/services/related-tickets", () => ({
  findRelatedTickets: findRelatedTicketsMock,
}));

const { GET } = await import("./route");

describe("related tickets route", () => {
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

  it("returns related tickets for the source ticket", async () => {
    findRelatedTicketsMock.mockResolvedValue([{ id: 2, title: "Similar" }]);

    const response = await GET(
      new NextRequest("http://test/api/tickets/1/related?n=3"),
      { params: Promise.resolve({ id: "1" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([{ id: 2, title: "Similar" }]);
    expect(findRelatedTicketsMock).toHaveBeenCalledWith(1, 1, 3);
  });

  it("returns 404 when the ticket does not exist", async () => {
    findRelatedTicketsMock.mockResolvedValue(null);

    const response = await GET(
      new NextRequest("http://test/api/tickets/999/related?n=3"),
      { params: Promise.resolve({ id: "999" }) },
    );

    expect(response.status).toBe(404);
  });
});