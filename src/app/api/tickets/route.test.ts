import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const listTicketsMock = vi.hoisted(() => vi.fn());
const createTicketMock = vi.hoisted(() => vi.fn());
const agentExistsMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/services/auth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/services/tickets", async () => {
  const actual = await vi.importActual<typeof import("@/lib/services/tickets")>(
    "@/lib/services/tickets",
  );
  return {
    ...actual,
    listTickets: listTicketsMock,
    createTicket: createTicketMock,
  };
});

vi.mock("@/lib/services/agents", () => ({
  agentExists: agentExistsMock,
}));

const { GET, POST } = await import("./route");

function createJsonRequest(body: unknown) {
  return new NextRequest("http://test/api/tickets", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("tickets collection route", () => {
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

  it("returns the ticket list for the tenant", async () => {
    listTicketsMock.mockResolvedValue([{ id: 1, title: "Ticket" }]);

    const response = await GET(
      new NextRequest("http://test/api/tickets?status=open"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([{ id: 1, title: "Ticket" }]);
  });

  it("rejects creating a ticket when the requester does not exist", async () => {
    agentExistsMock.mockResolvedValue(false);

    const response = await POST(
      createJsonRequest({
        title: "Broken printer",
        description: "Printer is jammed and will not print.",
        priority: "medium",
        category: "Hardware Integration",
        requesterId: 99,
        assigneeId: null,
        tags: ["printer"],
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        error: expect.stringMatching(/requester/i),
      }),
    );
    expect(createTicketMock).not.toHaveBeenCalled();
  });

  it("creates a ticket when requester and assignee exist", async () => {
    agentExistsMock.mockResolvedValue(true);
    createTicketMock.mockResolvedValue({ id: 55, title: "Broken printer" });

    const response = await POST(
      createJsonRequest({
        title: "Broken printer",
        description: "Printer is jammed and will not print.",
        priority: "medium",
        category: "Hardware Integration",
        requesterId: 7,
        assigneeId: 8,
        tags: ["printer"],
      }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ id: 55, title: "Broken printer" });
    expect(createTicketMock).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ requesterId: 7, assigneeId: 8 }),
    );
  });
});
