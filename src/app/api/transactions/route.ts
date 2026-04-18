import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireSession, requireStaffRole } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { CommissionModel } from "@/models/Commission";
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

const MILESTONE_STATUSES = new Set(["pending", "paid", "overdue"]);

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

function sanitizePaymentMilestones(input: unknown) {
  if (!Array.isArray(input)) {
    return undefined;
  }

  const milestones = input
    .filter((item: unknown) => typeof item === "object" && item !== null)
    .slice(0, 20)
    .map((item: { label?: unknown; amount?: unknown; status?: unknown; dueDate?: unknown }) => {
      const label = normalizeString(item.label);
      const amount = normalizeNumber(item.amount);
      const status = normalizeString(item.status) || "pending";
      const dueDateRaw = normalizeString(item.dueDate);
      const dueDate = dueDateRaw ? new Date(dueDateRaw) : undefined;

      if (!label || typeof amount !== "number" || amount < 0 || !MILESTONE_STATUSES.has(status)) {
        return null;
      }

      return {
        label,
        amount,
        status,
        dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : undefined,
      };
    })
    .filter(
      (
        item,
      ): item is { label: string; amount: number; status: string; dueDate: Date | undefined } => item !== null,
    );

  return milestones;
}

export async function GET(request: NextRequest) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const page = normalizePagination(request.nextUrl.searchParams.get("page"), 1, 1000);
    const limit = normalizePagination(request.nextUrl.searchParams.get("limit"), 10, 50);
    const skip = (page - 1) * limit;

    const status = normalizeString(request.nextUrl.searchParams.get("status"));
    const agentId = normalizeString(request.nextUrl.searchParams.get("agentId"));

    const transactionFilter: Record<string, unknown> = {};
    if (status) {
      if (!AGREEMENT_STATUSES.has(status)) {
        return NextResponse.json(
          {
            error:
              "status must be one of: initiated, dueDiligence, financing, signed, closed, cancelled.",
          },
          { status: 400 },
        );
      }

      transactionFilter.agreementStatus = status;
    }

    const isAdmin = auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin";

    const offerFilter: Record<string, unknown> = {};
    if (auth.session.role === "customer") {
      offerFilter.$or = [
        { buyerId: new mongoose.Types.ObjectId(auth.session.userId) },
        { sellerId: new mongoose.Types.ObjectId(auth.session.userId) },
      ];
    }

    if (auth.session.role === "agent") {
      offerFilter.agentId = new mongoose.Types.ObjectId(auth.session.userId);
    }

    if (agentId) {
      if (!mongoose.Types.ObjectId.isValid(agentId)) {
        return NextResponse.json({ error: "agentId is not valid." }, { status: 400 });
      }

      if (!isAdmin && auth.session.role !== "agent") {
        return NextResponse.json({ error: "Insufficient permissions for agentId filter." }, { status: 403 });
      }

      offerFilter.agentId = new mongoose.Types.ObjectId(agentId);
    }

    if (Object.keys(offerFilter).length > 0) {
      const offersForScope = await OfferModel.find(offerFilter).select({ _id: 1 }).lean();

      if (offersForScope.length === 0) {
        return NextResponse.json({
          data: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 1,
          },
        });
      }

      transactionFilter.offerId = {
        $in: offersForScope.map((offer) => offer._id),
      };
    }

    const [transactions, total] = await Promise.all([
      TransactionModel.find(transactionFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TransactionModel.countDocuments(transactionFilter),
    ]);

    const offerIds = transactions.map((item) => item.offerId);

    const [offers, commissions] = await Promise.all([
      OfferModel.find({ _id: { $in: offerIds } })
        .select({ propertyId: 1, buyerId: 1, sellerId: 1, agentId: 1, status: 1, offeredPrice: 1, currency: 1 })
        .lean(),
      CommissionModel.find({ transactionId: { $in: transactions.map((item) => item._id) } })
        .select({ transactionId: 1, rate: 1, grossCommission: 1, payoutStatus: 1 })
        .lean(),
    ]);

    const propertyIds = offers.map((offer) => offer.propertyId);
    const properties = await PropertyModel.find({ _id: { $in: propertyIds } })
      .select({ title: 1, address: 1, purpose: 1, price: 1, currency: 1 })
      .lean();

    const offerMap = new Map(offers.map((offer) => [offer._id.toString(), offer]));
    const propertyMap = new Map(properties.map((property) => [property._id.toString(), property]));
    const commissionMap = new Map(commissions.map((item) => [toId(item.transactionId), item]));

    return NextResponse.json({
      data: transactions.map((transaction) => {
        const offer = offerMap.get(toId(transaction.offerId));
        const property = offer ? propertyMap.get(toId(offer.propertyId)) : undefined;
        const commission = commissionMap.get(transaction._id.toString());

        return {
          id: transaction._id.toString(),
          offerId: toId(transaction.offerId),
          agreementStatus: transaction.agreementStatus,
          finalAmount: transaction.finalAmount,
          currency: transaction.currency,
          closingDate: transaction.closingDate,
          dueDiligence: transaction.dueDiligence,
          paymentMilestones: transaction.paymentMilestones,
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
          property: property
            ? {
                id: property._id.toString(),
                title: property.title,
                city: property.address.city,
                price: property.price,
                currency: property.currency,
                purpose: property.purpose,
              }
            : null,
          commission: commission
            ? {
                rate: commission.rate,
                grossCommission: commission.grossCommission,
                payoutStatus: commission.payoutStatus,
              }
            : null,
          createdAt: transaction.createdAt,
          updatedAt: transaction.updatedAt,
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
    console.error("Failed to fetch transactions", error);
    return NextResponse.json({ error: "Unable to fetch transactions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const offerId = normalizeString(body.offerId);
    const agreementStatus = normalizeString(body.agreementStatus) || "initiated";
    const currency = normalizeString(body.currency) || "USD";
    const finalAmount = normalizeNumber(body.finalAmount);
    const commissionRate = normalizeNumber(body.commissionRate);
    const paymentMilestones = sanitizePaymentMilestones(body.paymentMilestones);

    const dueDiligenceStatus = normalizeString(body.dueDiligence?.status) || "pending";
    const dueDiligenceNotes = normalizeString(body.dueDiligence?.notes);

    if (!mongoose.Types.ObjectId.isValid(offerId)) {
      return NextResponse.json({ error: "offerId is required and must be valid." }, { status: 400 });
    }

    if (!AGREEMENT_STATUSES.has(agreementStatus)) {
      return NextResponse.json(
        {
          error:
            "agreementStatus must be one of: initiated, dueDiligence, financing, signed, closed, cancelled.",
        },
        { status: 400 },
      );
    }

    if (!["pending", "inProgress", "completed", "failed"].includes(dueDiligenceStatus)) {
      return NextResponse.json(
        {
          error: "dueDiligence.status must be one of: pending, inProgress, completed, failed.",
        },
        { status: 400 },
      );
    }

    let closingDate: Date | undefined;
    if (body.closingDate) {
      const parsed = new Date(String(body.closingDate));
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "closingDate is invalid." }, { status: 400 });
      }
      closingDate = parsed;
    }

    await connectToDatabase();

    const offer = await OfferModel.findById(offerId).lean();
    if (!offer) {
      return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    }

    const setPayload: Record<string, unknown> = {
      agreementStatus,
      currency,
      dueDiligence: {
        status: dueDiligenceStatus,
        notes: dueDiligenceNotes || undefined,
      },
    };

    if (typeof finalAmount === "number") {
      setPayload.finalAmount = finalAmount;
    }

    if (closingDate) {
      setPayload.closingDate = closingDate;
    }

    if (paymentMilestones) {
      setPayload.paymentMilestones = paymentMilestones;
    }

    const transaction = await TransactionModel.findOneAndUpdate(
      { offerId: offer._id },
      {
        $setOnInsert: {
          offerId: offer._id,
        },
        $set: setPayload,
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    ).lean();

    if (!transaction) {
      return NextResponse.json({ error: "Unable to create transaction." }, { status: 500 });
    }

    if (offer.agentId && typeof (transaction.finalAmount ?? offer.offeredPrice) === "number") {
      const rate =
        typeof commissionRate === "number" && commissionRate >= 0 && commissionRate <= 100
          ? commissionRate
          : 2.5;
      const amount = Number(((transaction.finalAmount ?? offer.offeredPrice) * (rate / 100)).toFixed(2));

      await CommissionModel.updateOne(
        { transactionId: transaction._id },
        {
          $setOnInsert: {
            transactionId: transaction._id,
            agentId: offer.agentId,
            brokerId:
              auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin"
                ? auth.session.userId
                : undefined,
            payoutStatus: "pending",
          },
          $set: {
            rate,
            grossCommission: amount,
          },
        },
        { upsert: true },
      );
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "transaction.upsert",
      entityType: "transaction",
      entityId: transaction._id.toString(),
      after: {
        offerId: transaction.offerId.toString(),
        agreementStatus: transaction.agreementStatus,
        finalAmount: transaction.finalAmount,
      },
      request,
    });

    return NextResponse.json(
      {
        message: "Transaction saved successfully.",
        data: {
          id: transaction._id.toString(),
          offerId: transaction.offerId.toString(),
          agreementStatus: transaction.agreementStatus,
          finalAmount: transaction.finalAmount,
          closingDate: transaction.closingDate,
          currency: transaction.currency,
          updatedAt: transaction.updatedAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to save transaction", error);
    return NextResponse.json({ error: "Unable to save transaction." }, { status: 500 });
  }
}