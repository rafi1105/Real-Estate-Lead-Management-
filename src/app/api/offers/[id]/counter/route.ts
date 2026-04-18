import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { OfferModel } from "@/models/Offer";
import { TransactionModel } from "@/models/Transaction";

const ALLOWED_STATUSES = new Set(["countered", "accepted", "rejected"]);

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

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid offer id." }, { status: 400 });
    }

    const body = await request.json();
    const status = normalizeString(body.status);
    const note = normalizeString(body.note) || "Offer updated";
    const offeredPrice = normalizeNumber(body.offeredPrice);

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "status must be one of: countered, accepted, rejected." },
        { status: 400 },
      );
    }

    if ((status === "countered" || status === "accepted") && typeof offeredPrice !== "number") {
      return NextResponse.json(
        { error: "offeredPrice is required when status is countered or accepted." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const updatePayload: Record<string, unknown> = {
      status,
      $push: {
        timeline: {
          action: status,
          at: new Date(),
          actorId: auth.session.userId,
          note,
        },
        negotiationHistory: {
          actorId: auth.session.userId,
          price: offeredPrice,
          message: note,
          at: new Date(),
        },
      },
    };

    if (typeof offeredPrice === "number") {
      updatePayload.offeredPrice = offeredPrice;
    }

    const offer = await OfferModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!offer) {
      return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    }

    if (status === "accepted") {
      await TransactionModel.updateOne(
        { offerId: offer._id },
        {
          $setOnInsert: {
            offerId: offer._id,
            agreementStatus: "initiated",
            finalAmount: offer.offeredPrice,
            currency: offer.currency,
          },
        },
        { upsert: true },
      );
    }

    return NextResponse.json({
      message: "Offer updated successfully.",
      data: {
        id: offer._id.toString(),
        status: offer.status,
        offeredPrice: offer.offeredPrice,
        updatedAt: offer.updatedAt,
      },
    });
  } catch (error) {
    console.error("Offer counter update failed", error);
    return NextResponse.json({ error: "Unable to update offer." }, { status: 500 });
  }
}
