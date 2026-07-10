import { NextResponse } from "next/server";

import { handleUnexpectedError, jsonError } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/services/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return jsonError("Not signed in", 401);
    }
    return NextResponse.json(user);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
