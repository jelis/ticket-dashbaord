import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const getTicketDetailMock = vi.hoisted(() => vi.fn());
const updateTicketMock = vi.hoisted(() => vi.fn());
const deleteTicketMock = vi.hoisted(() => vi.fn());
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
    getTicketDetail: getTicketDetailMock,
    updateTicket: updateTicketMock,
    deleteTicket: deleteTicketMock,
  };
});

vi.mock("@/lib/services/agents", () => ({
  agentExists: agentExistsMock,
}));

const { GET, PUT, DELETE } = await import("./route");

function createJsonRequest(body: unknown) {
  return new Request("http://test/api/tickets/1", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("ticket detail route", () => {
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

  it("returns the ticket detail", async () => {
    getTicketDetailMock.mockResolvedValue({ id: 1, title: "Ticket" });

    const response = await GET(new Request("http://test/api/tickets/1"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: 1, title: "Ticket" });
  });

  it("rejects assigning a ticket to a missing agent", async () => {
    agentExistsMock.mockResolvedValue(false);

    const response = await PUT(createJsonRequest({ assigneeId: 999 }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        error: expect.stringMatching(/does not exist/i),
      }),
    );
    expect(updateTicketMock).not.toHaveBeenCalled();
  });

  it("updates an assignment-only ticket change", async () => {
    agentExistsMock.mockResolvedValue(true);
    updateTicketMock.mockResolvedValue({ id: 1, assigneeId: 8 });

    const response = await PUT(createJsonRequest({ assigneeId: 8 }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: 1, assigneeId: 8 });
    expect(updateTicketMock).toHaveBeenCalledWith(1, 1, { assigneeId: 8 });
  });

  it("deletes a ticket", async () => {
    deleteTicketMock.mockResolvedValue(true);

    const response = await DELETE(new Request("http://test/api/tickets/1"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(204);
    expect(deleteTicketMock).toHaveBeenCalledWith(1, 1);
  });
});