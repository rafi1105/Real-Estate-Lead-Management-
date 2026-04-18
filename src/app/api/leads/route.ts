import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { selectAgentForLead } from "@/lib/automation/leadRouting";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { NotificationModel } from "@/models/Notification";

const ALLOWED_INTEREST_TYPES = new Set(["buy", "rent", "sell"]);
const ALLOWED_SOURCES = new Set(["website", "ads", "referral", "manual"]);

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const fullName = normalizeString(body.fullName);
    const email = normalizeString(body.email).toLowerCase();
    const phone = normalizeString(body.phone);
    const interestType = normalizeString(body.interestType);
    const source = normalizeString(body.source) || "website";
    const notes = normalizeString(body.notes);
    const preferredLocation = normalizeString(body.preferredLocation);
    const propertyId = normalizeString(body.propertyId);
    const assignedAgentIdInput = normalizeString(body.assignedAgentId);
    const budgetMin = normalizeNumber(body.budgetMin);
    const budgetMax = normalizeNumber(body.budgetMax);

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: "fullName is required and must be at least 2 characters." },
        { status: 400 },
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "A valid email is required." },
        { status: 400 },
      );
    }

    if (!ALLOWED_INTEREST_TYPES.has(interestType)) {
      return NextResponse.json(
        { error: "interestType must be one of: buy, rent, sell." },
        { status: 400 },
      );
    }

    if (!ALLOWED_SOURCES.has(source)) {
      return NextResponse.json(
        { error: "source must be one of: website, ads, referral, manual." },
        { status: 400 },
      );
    }

    if (propertyId && !mongoose.Types.ObjectId.isValid(propertyId)) {
      return NextResponse.json(
        { error: "propertyId must be a valid ObjectId when provided." },
        { status: 400 },
      );
    }

    if (assignedAgentIdInput && !mongoose.Types.ObjectId.isValid(assignedAgentIdInput)) {
      return NextResponse.json(
        { error: "assignedAgentId must be a valid ObjectId when provided." },
        { status: 400 },
      );
    }

    if (
      typeof budgetMin === "number" &&
      typeof budgetMax === "number" &&
      budgetMin > budgetMax
    ) {
      return NextResponse.json(
        { error: "budgetMin cannot be greater than budgetMax." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    let assignedAgentId: string | undefined;
    let routingReason: string | undefined;

    if (assignedAgentIdInput) {
      assignedAgentId = assignedAgentIdInput;
      routingReason = "Assigned from request payload.";
    } else {
      const routing = await selectAgentForLead({
        preferredLocation,
        propertyId,
      });

      if (routing) {
        assignedAgentId = routing.agentId;
        routingReason = routing.reason;
      }
    }

    const lead = await LeadModel.create({
      contact: {
        fullName,
        email,
        phone: phone || undefined,
      },
      source,
      interestType,
      assignedAgentId: assignedAgentId || undefined,
      notes: notes || undefined,
      preferredLocation: preferredLocation || undefined,
      propertyId: propertyId || undefined,
      budgetRange:
        typeof budgetMin === "number" || typeof budgetMax === "number"
          ? {
              min: budgetMin,
              max: budgetMax,
              currency: "USD",
            }
          : undefined,
      stage: "new",
      score: assignedAgentId ? 18 : 10,
      nextFollowUpAt: assignedAgentId ? new Date(Date.now() + 30 * 60 * 1000) : undefined,
      tags: assignedAgentId ? ["autoAssigned"] : [],
    });

    if (assignedAgentId) {
      await NotificationModel.create({
        userId: new mongoose.Types.ObjectId(assignedAgentId),
        channel: "inApp",
        title: "A new lead has been assigned to you.",
        payload: {
          leadId: lead._id.toString(),
          fullName,
          email,
          interestType,
          preferredLocation: preferredLocation || undefined,
          routingReason,
        },
        read: false,
      });
    }

    return NextResponse.json(
      {
        message: "Lead captured successfully.",
        data: {
          id: lead._id.toString(),
          stage: lead.stage,
          assignedAgentId: lead.assignedAgentId ? lead.assignedAgentId.toString() : null,
          routingReason: routingReason || null,
          createdAt: lead.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Lead capture failed", error);

    return NextResponse.json(
      {
        error: "Unable to create lead at this time.",
      },
      { status: 500 },
    );
  }
}
