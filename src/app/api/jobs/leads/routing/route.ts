import { NextResponse } from "next/server";

import { requireRole } from "@/lib/auth/access";
import { routeUnassignedLeads } from "@/lib/automation/leadRouting";

function normalizeLimit(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(1, Math.min(500, Math.floor(value)));
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) {
      return Math.max(1, Math.min(500, Math.floor(parsed)));
    }
  }

  return 100;
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json().catch(() => ({}));

    const result = await routeUnassignedLeads({
      limit: normalizeLimit(body.limit),
      actorId: auth.session.userId,
      request,
    });

    return NextResponse.json({
      message: "Lead routing automation completed.",
      data: result,
    });
  } catch (error) {
    console.error("Lead routing job failed", error);
    return NextResponse.json({ error: "Unable to run lead routing automation." }, { status: 500 });
  }
}