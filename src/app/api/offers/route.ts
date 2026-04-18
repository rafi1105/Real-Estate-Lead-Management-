import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { OfferModel } from "@/models/Offer";

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const propertyId = normalizeString(body.propertyId);
    const sellerId = normalizeString(body.sellerId);
    const agentId = normalizeString(body.agentId);
    const leadId = normalizeString(body.leadId);
    const buyerIdRaw = normalizeString(body.buyerId);
    const currency = normalizeString(body.currency) || "USD";
    const note = normalizeString(body.note);
    const offeredPrice = normalizeNumber(body.offeredPrice);

    const contingencies = Array.isArray(body.contingencies)
      ? body.contingencies
          .filter((item: unknown) => typeof item === "string")
          .map((item: string) => item.trim())
          .filter(Boolean)
      : [];

    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return NextResponse.json(
        { error: "propertyId is required and must be valid." },
        { status: 400 },
      );
    }

    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return NextResponse.json({ error: "sellerId is required and must be valid." }, { status: 400 });
    }

    if (agentId && !mongoose.Types.ObjectId.isValid(agentId)) {
      return NextResponse.json({ error: "agentId is not valid." }, { status: 400 });
    }

    if (leadId && !mongoose.Types.ObjectId.isValid(leadId)) {
      return NextResponse.json({ error: "leadId is not valid." }, { status: 400 });
    }

    if (typeof offeredPrice !== "number" || offeredPrice < 0) {
      return NextResponse.json({ error: "offeredPrice must be a valid number." }, { status: 400 });
    }

    const buyerId = auth.session.role === "customer" ? auth.session.userId : buyerIdRaw;

    if (!mongoose.Types.ObjectId.isValid(buyerId)) {
      return NextResponse.json(
        { error: "buyerId is required and must be valid for staff-created offers." },
        { status: 400 },
      );
    }

    let expiresAt: Date | undefined;
    if (body.expiresAt) {
      const parsed = new Date(String(body.expiresAt));
      if (!Number.isNaN(parsed.getTime())) {
        expiresAt = parsed;
      }
    }

    await connectToDatabase();

    const offer = await OfferModel.create({
      propertyId,
      buyerId,
      sellerId,
      agentId: agentId || undefined,
      offeredPrice,
      currency,
      contingencies,
      status: "submitted",
      timeline: [
        {
          action: "submitted",
          at: new Date(),
          actorId: auth.session.userId,
          note: note || "Offer submitted",
        },
      ],
      negotiationHistory: [
        {
          actorId: auth.session.userId,
          price: offeredPrice,
          message: note || "Initial offer",
          at: new Date(),
        },
      ],
      expiresAt,
    });

    if (leadId) {
      await LeadModel.findByIdAndUpdate(leadId, {
        stage: "offerSent",
        lastContactAt: new Date(),
      });
    }

    return NextResponse.json(
      {
        message: "Offer submitted successfully.",
        data: {
          id: offer._id.toString(),
          propertyId: offer.propertyId.toString(),
          buyerId: offer.buyerId.toString(),
          sellerId: offer.sellerId.toString(),
          offeredPrice: offer.offeredPrice,
          status: offer.status,
          createdAt: offer.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Offer creation failed", error);
    return NextResponse.json({ error: "Unable to create offer." }, { status: 500 });
  }
}
