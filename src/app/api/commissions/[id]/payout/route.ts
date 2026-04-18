import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireRole } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { CommissionModel } from "@/models/Commission";
import { NotificationModel } from "@/models/Notification";

const PAYOUT_STATUSES = new Set(["pending", "approved", "paid", "onHold"]);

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

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid commission id." }, { status: 400 });
    }

    const body = await request.json();
    const payoutStatus = normalizeString(body.payoutStatus);
    const notes = normalizeString(body.notes);

    if (!PAYOUT_STATUSES.has(payoutStatus)) {
      return NextResponse.json(
        { error: "payoutStatus must be one of: pending, approved, paid, onHold." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const existing = await CommissionModel.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Commission not found." }, { status: 404 });
    }

    const updated = await CommissionModel.findByIdAndUpdate(
      id,
      {
        payoutStatus,
        payoutDate: payoutStatus === "paid" ? new Date() : undefined,
        notes: notes || existing.notes,
      },
      {
        new: true,
        runValidators: true,
      },
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Commission not found." }, { status: 404 });
    }

    await NotificationModel.create({
      userId: updated.agentId,
      channel: "inApp",
      title: `Commission payout status updated to ${updated.payoutStatus}.`,
      payload: {
        commissionId: updated._id.toString(),
        payoutStatus: updated.payoutStatus,
        payoutDate: updated.payoutDate,
      },
      read: false,
    });

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "commission.payout.update",
      entityType: "commission",
      entityId: updated._id.toString(),
      before: {
        payoutStatus: existing.payoutStatus,
        payoutDate: existing.payoutDate,
      },
      after: {
        payoutStatus: updated.payoutStatus,
        payoutDate: updated.payoutDate,
      },
      request,
    });

    return NextResponse.json({
      message: "Commission payout updated.",
      data: {
        id: updated._id.toString(),
        transactionId: toId(updated.transactionId),
        agentId: toId(updated.agentId),
        payoutStatus: updated.payoutStatus,
        payoutDate: updated.payoutDate,
        notes: updated.notes,
      },
    });
  } catch (error) {
    console.error("Failed to update commission payout", error);
    return NextResponse.json({ error: "Unable to update payout status." }, { status: 500 });
  }
}