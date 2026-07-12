import { NextResponse } from "next/server";

import { handleUnexpectedError } from "@/lib/api-utils";
import { OPENAPI_SPEC } from "@/lib/openapi";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(OPENAPI_SPEC);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
