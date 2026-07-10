import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.hoisted(() => vi.fn());
const getTicketDetailMock = vi.hoisted(() => vi.fn());
const findFirstMock = vi.hoisted(() => vi.fn());

// The PATCH handler runs inside db.transaction: a locked ticket select,
// a resolution-note count select, then the update. The mock replays
// queued rows for the two selects in order.
const txSelectQueue = vi.hoisted(() => ({ rows: [] as unknown[][] }));
const txUpdateChainMock = vi.hoisted(() => ({ where: vi.fn() }));
const txUpdateSetMock = vi.hoisted(() => vi.fn(() => txUpdateChainMock));
const txUpdateMock = vi.hoisted(() => vi.fn(() => ({ set: txUpdateSetMock })));
const txMock = vi.hoisted(() => ({
  select: vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn(() => {
        const promise = Promise.resolve(txSelectQueue.rows.shift() ?? []);
        // Drizzle builders are thenable; `.for("update")` is the row lock.
        return {
          for: vi.fn(() => promise),
          then: promise.then.bind(promise),
        };
      }),
    })),
  })),
  update: txUpdateMock,
}));

vi.mock("@/db", () => ({
  db: {
    query: {
      tickets: {
        findFirst: findFirstMock,
      },
    },
    transaction: vi.fn(async (fn: (tx: typeof txMock) => unknown) => fn(txMock)),
  },
}));

vi.mock("@/lib/services/auth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/services/tickets", () => ({
  getTicketDetail: getTicketDetailMock,
}));

const { GET, PATCH } = await import("./route");

function createJsonRequest(body: unknown) {
  return new Request("http://test/api/tickets/1/status", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("ticket status route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txSelectQueue.rows = [];
    requireAuthMock.mockResolvedValue({
      ok: true,
      user: {
        id: 10,
        name: "Agent",
        email: "agent@example.com",
        role: "agent",
        tenantId: 1,
        tenantName: "Tenant",
      },
      tenantId: 1,
    });
  });

  it("returns the valid next status list for the ticket", async () => {
    findFirstMock.mockResolvedValue({
      id: 1,
      status: "open",
      assigneeId: null,
    });

    const response = await GET(new Request("http://test/api/tickets/1/status"), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ticketId: 1,
      status: "open",
      assigneeId: null,
      validNextStatuses: [],
    });
  });

  it("returns 404 when the ticket does not exist in the tenant", async () => {
    txSelectQueue.rows = [[]];

    const response = await PATCH(createJsonRequest({ status: "in_progress" }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(404);
    expect(txUpdateMock).not.toHaveBeenCalled();
  });

  it("rejects resolving a ticket before a resolution note exists", async () => {
    txSelectQueue.rows = [
      [{ id: 1, status: "in_progress", assigneeId: 2 }],
      [{ count: 0 }],
    ];

    const response = await PATCH(createJsonRequest({ status: "resolved" }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        error: expect.stringMatching(/resolution note/i),
      }),
    );
    expect(txUpdateMock).not.toHaveBeenCalled();
  });

  it("updates a valid workflow transition and returns the ticket detail", async () => {
    txSelectQueue.rows = [
      [{ id: 1, status: "open", assigneeId: 2 }],
      [{ count: 0 }],
    ];
    getTicketDetailMock.mockResolvedValue({
      id: 1,
      status: "in_progress",
      assigneeId: 2,
      comments: [],
    });

    const response = await PATCH(createJsonRequest({ status: "in_progress" }), {
      params: Promise.resolve({ id: "1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      id: 1,
      status: "in_progress",
      assigneeId: 2,
      comments: [],
    });
    expect(txUpdateMock).toHaveBeenCalledTimes(1);
    expect(txUpdateSetMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: "in_progress" }),
    );
    expect(txUpdateChainMock.where).toHaveBeenCalledTimes(1);
  });
});
