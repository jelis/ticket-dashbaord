import { afterEach, describe, expect, it, vi } from "vitest";

describe("session secret resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("boots in production even when SESSION_SECRET is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", undefined);

    vi.resetModules();
    const auth = await import("./auth");

    const token = auth.createSessionToken(42);

    expect(auth.verifySessionToken(token)).toBe(42);
  });
});
