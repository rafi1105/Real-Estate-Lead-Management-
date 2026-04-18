import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { MessageModel } from "@/models/Message";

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
      return NextResponse.json({ error: "Invalid message id." }, { status: 400 });
    }

    await connectToDatabase();

    const message = await MessageModel.findById(id).lean();
    if (!message) {
      return NextResponse.json({ error: "Message not found." }, { status: 404 });
    }

    const receiverId = toId(message.receiverId);
    const canForceRead = auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin";

    if (receiverId !== auth.session.userId && !canForceRead) {
      return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    }

    const updated = await MessageModel.findByIdAndUpdate(
      id,
      {
        readAt: new Date(),
      },
      {
        new: true,
        runValidators: true,
      },
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Message not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "message.read",
      entityType: "message",
      entityId: updated._id.toString(),
      after: {
        readAt: updated.readAt,
      },
      request,
    });

    return NextResponse.json({
      message: "Message marked as read.",
      data: {
        id: updated._id.toString(),
        readAt: updated.readAt,
      },
    });
  } catch (error) {
    console.error("Failed to mark message as read", error);
    return NextResponse.json({ error: "Unable to update message state." }, { status: 500 });
  }
}