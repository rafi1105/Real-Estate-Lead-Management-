import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { TourModel } from "@/models/Tour";

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function parseSlots(input: unknown): Date[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((value) => {
      if (typeof value !== "string") {
        return null;
      }

      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    })
    .filter((value): value is Date => value !== null)
    .slice(0, 5);
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const leadId = normalizeString(body.leadId);
    const propertyId = normalizeString(body.propertyId);
    const agentId = normalizeString(body.agentId);
    const feedback = normalizeString(body.feedback);
    const requestedSlots = parseSlots(body.requestedSlots);

    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      return NextResponse.json({ error: "leadId is required and must be valid." }, { status: 400 });
    }

    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return NextResponse.json(
        { error: "propertyId is required and must be valid." },
        { status: 400 },
      );
    }

    if (agentId && !mongoose.Types.ObjectId.isValid(agentId)) {
      return NextResponse.json({ error: "agentId is not valid." }, { status: 400 });
    }

    if (requestedSlots.length === 0) {
      return NextResponse.json(
        { error: "requestedSlots must contain at least one valid datetime value." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const lead = await LeadModel.findById(leadId).lean();
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const tour = await TourModel.create({
      leadId,
      propertyId,
      agentId: agentId || lead.assignedAgentId || undefined,
      requestedSlots,
      feedback: feedback || undefined,
      status: "requested",
    });

    const leadUpdate: Record<string, unknown> = {
      stage: "tourPlanned",
    };

    if (agentId) {
      leadUpdate.assignedAgentId = new mongoose.Types.ObjectId(agentId);
    }

    await LeadModel.findByIdAndUpdate(leadId, leadUpdate, {
      runValidators: true,
    });

    return NextResponse.json(
      {
        message: "Tour request created.",
        data: {
          id: tour._id.toString(),
          leadId: tour.leadId.toString(),
          propertyId: tour.propertyId.toString(),
          status: tour.status,
          requestedSlots: tour.requestedSlots,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Tour request failed", error);
    return NextResponse.json({ error: "Unable to request tour." }, { status: 500 });
  }
}
