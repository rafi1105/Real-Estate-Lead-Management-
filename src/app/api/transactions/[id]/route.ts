import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireSession, requireStaffRole } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { CommissionModel } from "@/models/Commission";
import { NotificationModel } from "@/models/Notification";
import { OfferModel } from "@/models/Offer";
import { PropertyModel } from "@/models/Property";
import { TransactionModel } from "@/models/Transaction";

const AGREEMENT_STATUSES = new Set([
  "initiated",
  "dueDiligence",
  "financing",
  "signed",
  "closed",
  "cancelled",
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

function toId(value: unknown): string {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && value !== null && "toString" in value) {
    return String(value);
  }

  return "";
}

function canAccessOffer(session: { role: string; userId: string }, offer: { buyerId?: unknown; sellerId?: unknown; agentId?: unknown }) {
  if (session.role === "brokerAdmin" || session.role === "superAdmin") {
    return true;
  }

  if (session.role === "agent") {
    return toId(offer.agentId) === session.userId;
  }

  return toId(offer.buyerId) === session.userId || toId(offer.sellerId) === session.userId;
}

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid transaction id." }, { status: 400 });
    }

    await connectToDatabase();

    const transaction = await TransactionModel.findById(id).lean();
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }

    const [offer, commission] = await Promise.all([
      OfferModel.findById(transaction.offerId)
        .select({ propertyId: 1, buyerId: 1, sellerId: 1, agentId: 1, status: 1, offeredPrice: 1, currency: 1 })
        .lean(),
      CommissionModel.findOne({ transactionId: transaction._id }).lean(),
    ]);

    if (!offer) {
      return NextResponse.json({ error: "Offer missing for transaction." }, { status: 404 });
    }

    if (!canAccessOffer(auth.session, offer)) {
      return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    }

    const property = await PropertyModel.findById(offer.propertyId)
      .select({ title: 1, address: 1, purpose: 1, price: 1, currency: 1 })
      .lean();

    return NextResponse.json({
      data: {
        id: transaction._id.toString(),
        offerId: toId(transaction.offerId),
        agreementStatus: transaction.agreementStatus,
        paymentMilestones: transaction.paymentMilestones,
        dueDiligence: transaction.dueDiligence,
        closingDate: transaction.closingDate,
        finalAmount: transaction.finalAmount,
        currency: transaction.currency,
        createdAt: transaction.createdAt,
        updatedAt: transaction.updatedAt,
        offer: {
          id: offer._id.toString(),
          propertyId: toId(offer.propertyId),
          buyerId: toId(offer.buyerId),
          sellerId: toId(offer.sellerId),
          agentId: toId(offer.agentId),
          status: offer.status,
          offeredPrice: offer.offeredPrice,
          currency: offer.currency,
        },
        property: property
          ? {
              id: property._id.toString(),
              title: property.title,
              city: property.address.city,
              purpose: property.purpose,
              price: property.price,
              currency: property.currency,
            }
          : null,
        commission: commission
          ? {
              id: commission._id.toString(),
              agentId: toId(commission.agentId),
              brokerId: toId(commission.brokerId),
              rate: commission.rate,
              grossCommission: commission.grossCommission,
              payoutStatus: commission.payoutStatus,
              payoutDate: commission.payoutDate,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Failed to fetch transaction", error);
    return NextResponse.json({ error: "Unable to fetch transaction." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid transaction id." }, { status: 400 });
    }

    const body = await request.json();

    await connectToDatabase();

    const existing = await TransactionModel.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }

    const offer = await OfferModel.findById(existing.offerId).lean();
    if (!offer) {
      return NextResponse.json({ error: "Offer missing for transaction." }, { status: 404 });
    }

    if (auth.session.role === "agent" && toId(offer.agentId) !== auth.session.userId) {
      return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    }

    const agreementStatus = normalizeString(body.agreementStatus);
    const finalAmount = normalizeNumber(body.finalAmount);
    const currency = normalizeString(body.currency);
    const commissionRate = normalizeNumber(body.commissionRate);

    if (agreementStatus && !AGREEMENT_STATUSES.has(agreementStatus)) {
      return NextResponse.json(
        {
          error:
            "agreementStatus must be one of: initiated, dueDiligence, financing, signed, closed, cancelled.",
        },
        { status: 400 },
      );
    }

    const updatePayload: Record<string, unknown> = {};

    if (agreementStatus) {
      updatePayload.agreementStatus = agreementStatus;
    }

    if (typeof finalAmount === "number" && finalAmount >= 0) {
      updatePayload.finalAmount = finalAmount;
    }

    if (currency) {
      updatePayload.currency = currency;
    }

    if (body.closingDate) {
      const closingDate = new Date(String(body.closingDate));
      if (Number.isNaN(closingDate.getTime())) {
        return NextResponse.json({ error: "closingDate is invalid." }, { status: 400 });
      }

      updatePayload.closingDate = closingDate;
    }

    if (body.dueDiligence && typeof body.dueDiligence === "object") {
      const status = normalizeString(body.dueDiligence.status) || existing.dueDiligence?.status || "pending";
      const notes = normalizeString(body.dueDiligence.notes);

      if (!["pending", "inProgress", "completed", "failed"].includes(status)) {
        return NextResponse.json(
          {
            error: "dueDiligence.status must be one of: pending, inProgress, completed, failed.",
          },
          { status: 400 },
        );
      }

      updatePayload.dueDiligence = {
        status,
        notes: notes || undefined,
      };
    }

    if (Array.isArray(body.paymentMilestones)) {
      updatePayload.paymentMilestones = body.paymentMilestones
        .filter((item: unknown) => typeof item === "object" && item !== null)
        .slice(0, 20)
        .map((item: { label?: unknown; amount?: unknown; status?: unknown; dueDate?: unknown }) => {
          const label = normalizeString(item.label);
          const amount = normalizeNumber(item.amount);
          const status = normalizeString(item.status) || "pending";
          const dueDateRaw = normalizeString(item.dueDate);
          const dueDate = dueDateRaw ? new Date(dueDateRaw) : undefined;

          if (!label || typeof amount !== "number" || amount < 0) {
            return null;
          }

          if (!["pending", "paid", "overdue"].includes(status)) {
            return null;
          }

          return {
            label,
            amount,
            status,
            dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : undefined,
          };
        })
        .filter(Boolean);
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "No valid updatable fields were provided." },
        { status: 400 },
      );
    }

    const updated = await TransactionModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }

    if (updated.agreementStatus === "closed" && offer.agentId) {
      const baseAmount = typeof updated.finalAmount === "number" ? updated.finalAmount : offer.offeredPrice;
      const rate =
        typeof commissionRate === "number" && commissionRate >= 0 && commissionRate <= 100
          ? commissionRate
          : 2.5;
      const grossCommission = Number((baseAmount * (rate / 100)).toFixed(2));

      await CommissionModel.updateOne(
        { transactionId: updated._id },
        {
          $setOnInsert: {
            transactionId: updated._id,
            agentId: offer.agentId,
            brokerId:
              auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin"
                ? auth.session.userId
                : undefined,
            payoutStatus: "pending",
          },
          $set: {
            rate,
            grossCommission,
          },
        },
        { upsert: true },
      );

      await NotificationModel.create({
        userId: offer.agentId,
        channel: "inApp",
        title: "Transaction closed. Commission has been calculated.",
        payload: {
          transactionId: updated._id.toString(),
          rate,
          grossCommission,
        },
      });
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "transaction.update",
      entityType: "transaction",
      entityId: updated._id.toString(),
      before: {
        agreementStatus: existing.agreementStatus,
        finalAmount: existing.finalAmount,
        closingDate: existing.closingDate,
      },
      after: {
        agreementStatus: updated.agreementStatus,
        finalAmount: updated.finalAmount,
        closingDate: updated.closingDate,
      },
      request,
    });

    return NextResponse.json({
      message: "Transaction updated.",
      data: {
        id: updated._id.toString(),
        agreementStatus: updated.agreementStatus,
        finalAmount: updated.finalAmount,
        closingDate: updated.closingDate,
        dueDiligence: updated.dueDiligence,
        paymentMilestones: updated.paymentMilestones,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error) {
    console.error("Failed to update transaction", error);
    return NextResponse.json({ error: "Unable to update transaction." }, { status: 500 });
  }
}