import { NextResponse } from "next/server";
import { z } from "zod";

/** Structured error body: `{ error: string, details?: unknown }`. */
export function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details === undefined ? { error: message } : { error: message, details },
    { status },
  );
}

export function validationError(error: z.ZodError) {
  return jsonError("Validation failed", 400, z.flattenError(error));
}

type ParsedBody =
  | { ok: true; body: unknown }
  | { ok: false; response: NextResponse };

export async function readJsonBody(request: Request): Promise<ParsedBody> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return {
      ok: false,
      response: jsonError("Request body must be valid JSON", 400),
    };
  }
}

const idSchema = z.coerce.number().int().positive();

export function parseId(raw: string): number | null {
  const result = idSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export function invalidIdResponse() {
  return jsonError("Invalid id: must be a positive integer", 400);
}

export function handleUnexpectedError(error: unknown) {
  console.error("Unhandled API error:", error);
  return jsonError("Internal server error", 500);
}

/** Narrow a thrown value to a PostgreSQL error with the given SQLSTATE code. */
export function isPgError(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === code
  );
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";
