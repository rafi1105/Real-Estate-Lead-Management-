import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireRole, requireStaffRole } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { CommissionModel } from "@/models/Commission";
import { NotificationModel } from "@/models/Notification";
import { OfferModel } from "@/models/Offer";
import { TransactionModel } from "@/models/Transaction";

const PAYOUT_STATUSES = new Set(["pending", "approved", "paid", "onHold"]);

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

function normalizePagination(raw: string | null, fallback: number, max: number): number {
  const parsed = Number(raw || fallback);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(1, Math.floor(parsed)));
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

export async function GET(request: NextRequest) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const page = normalizePagination(request.nextUrl.searchParams.get("page"), 1, 1000);
    const limit = normalizePagination(request.nextUrl.searchParams.get("limit"), 10, 60);
    const skip = (page - 1) * limit;

    const status = normalizeString(request.nextUrl.searchParams.get("payoutStatus"));
    const agentIdParam = normalizeString(request.nextUrl.searchParams.get("agentId"));

    const filter: Record<string, unknown> = {};

    if (auth.session.role === "agent") {
      filter.agentId = new mongoose.Types.ObjectId(auth.session.userId);
    } else if (agentIdParam) {
      if (!mongoose.Types.ObjectId.isValid(agentIdParam)) {
        return NextResponse.json({ error: "agentId is not valid." }, { status: 400 });
      }

      filter.agentId = new mongoose.Types.ObjectId(agentIdParam);
    }

    if (status) {
      if (!PAYOUT_STATUSES.has(status)) {
        return NextResponse.json(
          { error: "payoutStatus must be one of: pending, approved, paid, onHold." },
          { status: 400 },
        );
      }

      filter.payoutStatus = status;
    }

    const [commissions, total] = await Promise.all([
      CommissionModel.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CommissionModel.countDocuments(filter),
    ]);

    const transactionIds = commissions.map((item) => item.transactionId);
    const transactions = await TransactionModel.find({ _id: { $in: transactionIds } })
      .select({ offerId: 1, agreementStatus: 1, finalAmount: 1, currency: 1, closingDate: 1 })
      .lean();
    const transactionMap = new Map(transactions.map((item) => [item._id.toString(), item]));

    const offerIds = transactions.map((item) => item.offerId);
    const offers = await OfferModel.find({ _id: { $in: offerIds } })
      .select({ propertyId: 1, buyerId: 1, sellerId: 1, agentId: 1, offeredPrice: 1, status: 1 })
      .lean();
    const offerMap = new Map(offers.map((item) => [item._id.toString(), item]));

    return NextResponse.json({
      data: commissions.map((commission) => {
        const transaction = transactionMap.get(toId(commission.transactionId));
        const offer = transaction ? offerMap.get(toId(transaction.offerId)) : undefined;

        return {
          id: commission._id.toString(),
          transactionId: toId(commission.transactionId),
          agentId: toId(commission.agentId),
          brokerId: toId(commission.brokerId),
          rate: commission.rate,
          grossCommission: commission.grossCommission,
          payoutStatus: commission.payoutStatus,
          payoutDate: commission.payoutDate,
          notes: commission.notes,
          transaction: transaction
            ? {
                id: transaction._id.toString(),
                agreementStatus: transaction.agreementStatus,
                finalAmount: transaction.finalAmount,
                currency: transaction.currency,
                closingDate: transaction.closingDate,
              }
            : null,
          offer: offer
            ? {
                id: offer._id.toString(),
                propertyId: toId(offer.propertyId),
                buyerId: toId(offer.buyerId),
                sellerId: toId(offer.sellerId),
                agentId: toId(offer.agentId),
                status: offer.status,
                offeredPrice: offer.offeredPrice,
              }
            : null,
          updatedAt: commission.updatedAt,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Failed to fetch commissions", error);
    return NextResponse.json({ error: "Unable to fetch commissions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const transactionId = normalizeString(body.transactionId);
    const agentIdInput = normalizeString(body.agentId);
    const rate = normalizeNumber(body.rate);
    const grossCommissionInput = normalizeNumber(body.grossCommission);
    const payoutStatus = normalizeString(body.payoutStatus) || "pending";
    const notes = normalizeString(body.notes);

    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
      return NextResponse.json(
        { error: "transactionId is required and must be valid." },
        { status: 400 },
      );
    }

    if (typeof rate !== "number" || rate < 0 || rate > 100) {
      return NextResponse.json({ error: "rate must be between 0 and 100." }, { status: 400 });
    }

    if (!PAYOUT_STATUSES.has(payoutStatus)) {
      return NextResponse.json(
        { error: "payoutStatus must be one of: pending, approved, paid, onHold." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const transaction = await TransactionModel.findById(transactionId).lean();
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }

    const offer = await OfferModel.findById(transaction.offerId).lean();
    if (!offer) {
      return NextResponse.json({ error: "Offer missing for transaction." }, { status: 404 });
    }

    const agentId = agentIdInput || toId(offer.agentId);
    if (!mongoose.Types.ObjectId.isValid(agentId)) {
      return NextResponse.json(
        { error: "A valid agentId is required (directly or from offer)." },
        { status: 400 },
      );
    }

    const finalAmount = typeof transaction.finalAmount === "number" ? transaction.finalAmount : offer.offeredPrice;
    const grossCommission =
      typeof grossCommissionInput === "number" && grossCommissionInput >= 0
        ? grossCommissionInput
        : Number((finalAmount * (rate / 100)).toFixed(2));

    const commission = await CommissionModel.findOneAndUpdate(
      { transactionId: transaction._id },
      {
        $setOnInsert: {
          transactionId: transaction._id,
          agentId,
          brokerId: auth.session.userId,
        },
        $set: {
          rate,
          grossCommission,
          payoutStatus,
          payoutDate: payoutStatus === "paid" ? new Date() : undefined,
          notes: notes || undefined,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    ).lean();

    if (!commission) {
      return NextResponse.json({ error: "Unable to save commission." }, { status: 500 });
    }

    await NotificationModel.create({
      userId: agentId,
      channel: "inApp",
      title: `Commission record ${commission.payoutStatus}.`,
      payload: {
        commissionId: commission._id.toString(),
        transactionId: transaction._id.toString(),
        amount: commission.grossCommission,
      },
      read: false,
    });

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "commission.upsert",
      entityType: "commission",
      entityId: commission._id.toString(),
      after: {
        transactionId,
        agentId,
        rate: commission.rate,
        grossCommission: commission.grossCommission,
        payoutStatus: commission.payoutStatus,
      },
      request,
    });

    return NextResponse.json(
      {
        message: "Commission saved.",
        data: {
          id: commission._id.toString(),
          transactionId: toId(commission.transactionId),
          agentId: toId(commission.agentId),
          rate: commission.rate,
          grossCommission: commission.grossCommission,
          payoutStatus: commission.payoutStatus,
          payoutDate: commission.payoutDate,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to save commission", error);
    return NextResponse.json({ error: "Unable to save commission." }, { status: 500 });
  }
}