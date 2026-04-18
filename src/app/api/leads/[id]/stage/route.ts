import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";

const ALLOWED_STAGES = new Set([
  "new",
  "contacted",
  "qualified",
  "tourPlanned",
  "offerSent",
  "negotiation",
  "closedWon",
  "closedLost",
]);

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid lead id." }, { status: 400 });
    }

    const body = await request.json();
    const stage = normalizeString(body.stage);
    const notes = normalizeString(body.notes);

    if (!ALLOWED_STAGES.has(stage)) {
      return NextResponse.json(
        {
          error:
            "stage must be one of: new, contacted, qualified, tourPlanned, offerSent, negotiation, closedWon, closedLost.",
        },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const updatePayload: {
      stage: string;
      lastContactAt?: Date;
      notes?: string;
    } = {
      stage,
    };

    if (stage !== "new") {
      updatePayload.lastContactAt = new Date();
    }

    if (notes) {
      updatePayload.notes = notes;
    }

    const lead = await LeadModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: "Lead stage updated.",
      data: {
        id: lead._id.toString(),
        stage: lead.stage,
        lastContactAt: lead.lastContactAt,
        notes: lead.notes,
        updatedAt: lead.updatedAt,
      },
    });
  } catch (error) {
    console.error("Lead stage update failed", error);
    return NextResponse.json({ error: "Unable to update lead stage." }, { status: 500 });
  }
}
