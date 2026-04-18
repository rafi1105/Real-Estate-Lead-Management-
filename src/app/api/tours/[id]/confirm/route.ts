import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { TourModel } from "@/models/Tour";

const ALLOWED_STATUSES = new Set(["confirmed", "completed", "cancelled"]);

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
      return NextResponse.json({ error: "Invalid tour id." }, { status: 400 });
    }

    const body = await request.json();
    const status = normalizeString(body.status) || "confirmed";
    const feedback = normalizeString(body.feedback);

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "status must be one of: confirmed, completed, cancelled." },
        { status: 400 },
      );
    }

    let confirmedSlot: Date | undefined;
    if (body.confirmedSlot) {
      const parsed = new Date(String(body.confirmedSlot));

      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "confirmedSlot is not a valid datetime." }, { status: 400 });
      }

      confirmedSlot = parsed;
    }

    await connectToDatabase();

    const updatePayload: Record<string, unknown> = {
      status,
      agentId: new mongoose.Types.ObjectId(auth.session.userId),
    };

    if (confirmedSlot) {
      updatePayload.confirmedSlot = confirmedSlot;
    }

    if (feedback) {
      updatePayload.feedback = feedback;
    }

    const tour = await TourModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!tour) {
      return NextResponse.json({ error: "Tour not found." }, { status: 404 });
    }

    if (status === "completed") {
      await LeadModel.findByIdAndUpdate(tour.leadId, {
        stage: "qualified",
        lastContactAt: new Date(),
      });
    }

    return NextResponse.json({
      message: "Tour updated successfully.",
      data: {
        id: tour._id.toString(),
        status: tour.status,
        confirmedSlot: tour.confirmedSlot,
        feedback: tour.feedback,
        leadId: tour.leadId.toString(),
      },
    });
  } catch (error) {
    console.error("Tour confirmation failed", error);
    return NextResponse.json({ error: "Unable to update tour." }, { status: 500 });
  }
}
