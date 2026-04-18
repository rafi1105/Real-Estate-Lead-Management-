import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { NotificationModel } from "@/models/Notification";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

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
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid notification id." }, { status: 400 });
    }

    await connectToDatabase();

    const notification = await NotificationModel.findById(id).lean();
    if (!notification) {
      return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    }

    const isOwner = toId(notification.userId) === auth.session.userId;
    const canManageAll = auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin";

    if (!isOwner && !canManageAll) {
      return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    }

    const updated = await NotificationModel.findByIdAndUpdate(
      id,
      {
        read: true,
        readAt: new Date(),
      },
      {
        new: true,
        runValidators: true,
      },
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "notification.markRead",
      entityType: "notification",
      entityId: updated._id.toString(),
      after: {
        read: updated.read,
        readAt: updated.readAt,
      },
      request,
    });

    return NextResponse.json({
      message: "Notification marked as read.",
      data: {
        id: updated._id.toString(),
        read: updated.read,
        readAt: updated.readAt,
      },
    });
  } catch (error) {
    console.error("Failed to mark notification as read", error);
    return NextResponse.json({ error: "Unable to update notification." }, { status: 500 });
  }
}