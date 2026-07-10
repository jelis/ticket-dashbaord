import { NextResponse } from "next/server";

import { TICKET_CATEGORIES, CATEGORY_LABELS, CATEGORY_COLORS } from "@/lib/constants";

export async function GET() {
  const categories = TICKET_CATEGORIES.map((category) => ({
    value: category,
    label: CATEGORY_LABELS[category],
    color: CATEGORY_COLORS[category],
  }));

  return NextResponse.json(categories);
}
