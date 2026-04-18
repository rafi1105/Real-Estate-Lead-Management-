import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireRole, requireSession } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { NotificationModel } from "@/models/Notification";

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

    const unreadOnly = request.nextUrl.searchParams.get("unreadOnly") === "1";
    const page = normalizePagination(request.nextUrl.searchParams.get("page"), 1, 1000);
    const limit = normalizePagination(request.nextUrl.searchParams.get("limit"), 20, 80);
    const skip = (page - 1) * limit;
    const userIdParam = normalizeString(request.nextUrl.searchParams.get("userId"));

    const canInspectAnotherUser = auth.session.role === "brokerAdmin" || auth.session.role === "superAdmin";
    const targetUserId = userIdParam && canInspectAnotherUser ? userIdParam : auth.session.userId;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return NextResponse.json({ error: "Invalid user scope." }, { status: 400 });
    }

    const filter: Record<string, unknown> = {
      userId: new mongoose.Types.ObjectId(targetUserId),
    };

    if (unreadOnly) {
      filter.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      NotificationModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      NotificationModel.countDocuments(filter),
      NotificationModel.countDocuments({
        userId: new mongoose.Types.ObjectId(targetUserId),
        read: false,
      }),
    ]);

    return NextResponse.json({
      data: notifications.map((item) => ({
        id: item._id.toString(),
        userId: toId(item.userId),
        channel: item.channel,
        title: item.title,
        payload: item.payload,
        read: item.read,
        readAt: item.readAt,
        createdAt: item.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      meta: {
        unreadCount,
        targetUserId,
      },
    });
  } catch (error) {
    console.error("Failed to fetch notifications", error);
    return NextResponse.json({ error: "Unable to fetch notifications." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const userId = normalizeString(body.userId);
    const title = normalizeString(body.title);
    const channel = normalizeString(body.channel) || "inApp";
    const payload = typeof body.payload === "object" && body.payload !== null ? body.payload : {};

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "userId is required and must be valid." }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: "title is required." }, { status: 400 });
    }

    if (!["inApp", "email", "sms", "push"].includes(channel)) {
      return NextResponse.json(
        { error: "channel must be one of: inApp, email, sms, push." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const notification = await NotificationModel.create({
      userId,
      channel,
      title,
      payload,
      read: false,
    });

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "notification.create",
      entityType: "notification",
      entityId: notification._id.toString(),
      after: {
        userId,
        channel,
        title,
      },
      request,
    });

    return NextResponse.json(
      {
        message: "Notification created.",
        data: {
          id: notification._id.toString(),
          userId: toId(notification.userId),
          title: notification.title,
          channel: notification.channel,
          read: notification.read,
          createdAt: notification.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create notification", error);
    return NextResponse.json({ error: "Unable to create notification." }, { status: 500 });
  }
}