import { NextResponse } from "next/server";

import { requireRole } from "@/lib/auth/access";
import { runLeadSlaAutomation } from "@/lib/automation/leadSla";

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.floor(value);
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return undefined;
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json().catch(() => ({}));

    const result = await runLeadSlaAutomation({
      actorId: auth.session.userId,
      request,
      slaMinutes: normalizeNumber(body.slaMinutes),
      escalationMinutes: normalizeNumber(body.escalationMinutes),
    });

    return NextResponse.json({
      message: "Lead SLA automation completed.",
      data: result,
    });
  } catch (error) {
    console.error("Lead SLA job failed", error);
    return NextResponse.json({ error: "Unable to run lead SLA automation." }, { status: 500 });
  }
}