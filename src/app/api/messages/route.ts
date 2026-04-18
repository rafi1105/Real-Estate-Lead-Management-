import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { buildConversationId } from "@/lib/messaging";
import { connectToDatabase } from "@/lib/mongodb";
import { MessageModel } from "@/models/Message";
import { NotificationModel } from "@/models/Notification";
import { UserModel } from "@/models/User";

const MESSAGE_TYPES = new Set(["text", "system", "attachment"]);

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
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
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const conversationId = normalizeString(request.nextUrl.searchParams.get("conversationId"));
    const withUserId = normalizeString(request.nextUrl.searchParams.get("withUserId"));
    const page = normalizePagination(request.nextUrl.searchParams.get("page"), 1, 1000);
    const limit = normalizePagination(request.nextUrl.searchParams.get("limit"), 20, 50);
    const skip = (page - 1) * limit;

    const canReadAll =
      (auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin") &&
      request.nextUrl.searchParams.get("all") === "1";

    let scopedConversationId = conversationId;
    if (withUserId) {
      if (!mongoose.Types.ObjectId.isValid(withUserId)) {
        return NextResponse.json({ error: "withUserId is not valid." }, { status: 400 });
      }

      if (withUserId === auth.session.userId) {
        return NextResponse.json(
          { error: "withUserId must be different from the authenticated user." },
          { status: 400 },
        );
      }

      scopedConversationId = buildConversationId(auth.session.userId, withUserId);
    }

    const filter: Record<string, unknown> = {};

    if (scopedConversationId) {
      filter.conversationId = scopedConversationId;
    }

    if (!canReadAll) {
      filter.$or = [
        { senderId: new mongoose.Types.ObjectId(auth.session.userId) },
        { receiverId: new mongoose.Types.ObjectId(auth.session.userId) },
      ];
    }

    const [messages, total, unreadCount] = await Promise.all([
      MessageModel.find(filter)
        .sort({ sentAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MessageModel.countDocuments(filter),
      MessageModel.countDocuments({
        receiverId: new mongoose.Types.ObjectId(auth.session.userId),
        readAt: { $exists: false },
      }),
    ]);

    return NextResponse.json({
      data: messages.map((message) => ({
        id: message._id.toString(),
        conversationId: message.conversationId,
        senderId: toId(message.senderId),
        receiverId: toId(message.receiverId),
        type: message.type,
        body: message.body,
        attachments: message.attachments,
        sentAt: message.sentAt,
        readAt: message.readAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      meta: {
        unreadCount,
        scope: canReadAll ? "global" : "participant",
      },
    });
  } catch (error) {
    console.error("Failed to fetch messages", error);
    return NextResponse.json({ error: "Unable to fetch messages." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const receiverId = normalizeString(body.receiverId);
    const explicitConversationId = normalizeString(body.conversationId);
    const typeRaw = normalizeString(body.type) || "text";
    const textBody = normalizeString(body.body);

    const attachments = Array.isArray(body.attachments)
      ? body.attachments
          .filter(
            (item: unknown) =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as { url?: unknown }).url === "string",
          )
          .slice(0, 5)
          .map((item: { name?: string; url: string; mimeType?: string; sizeBytes?: number }) => ({
            name: normalizeString(item.name),
            url: normalizeString(item.url),
            mimeType: normalizeString(item.mimeType),
            sizeBytes:
              typeof item.sizeBytes === "number" && Number.isFinite(item.sizeBytes) && item.sizeBytes >= 0
                ? item.sizeBytes
                : undefined,
          }))
      : [];

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return NextResponse.json(
        { error: "receiverId is required and must be valid." },
        { status: 400 },
      );
    }

    if (receiverId === auth.session.userId) {
      return NextResponse.json({ error: "Cannot send a message to yourself." }, { status: 400 });
    }

    if (!MESSAGE_TYPES.has(typeRaw)) {
      return NextResponse.json(
        { error: "type must be one of: text, system, attachment." },
        { status: 400 },
      );
    }

    if (!textBody && attachments.length === 0) {
      return NextResponse.json(
        { error: "Message body or at least one attachment is required." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const receiverExists = await UserModel.exists({ _id: receiverId });
    if (!receiverExists) {
      return NextResponse.json({ error: "receiverId was not found." }, { status: 404 });
    }

    const conversationId = explicitConversationId || buildConversationId(auth.session.userId, receiverId);

    const message = await MessageModel.create({
      conversationId,
      senderId: auth.session.userId,
      receiverId,
      type: typeRaw,
      body: textBody,
      attachments,
      sentAt: new Date(),
    });

    await NotificationModel.create({
      userId: receiverId,
      channel: "inApp",
      title: `New message from ${auth.session.email}`,
      payload: {
        conversationId,
        messageId: message._id.toString(),
      },
      read: false,
    });

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "message.send",
      entityType: "message",
      entityId: message._id.toString(),
      after: {
        conversationId,
        receiverId,
        type: typeRaw,
      },
      request,
    });

    return NextResponse.json(
      {
        message: "Message sent successfully.",
        data: {
          id: message._id.toString(),
          conversationId: message.conversationId,
          senderId: toId(message.senderId),
          receiverId: toId(message.receiverId),
          type: message.type,
          body: message.body,
          sentAt: message.sentAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to send message", error);
    return NextResponse.json({ error: "Unable to send message." }, { status: 500 });
  }
}