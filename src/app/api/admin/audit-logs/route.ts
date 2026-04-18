import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { AuditLogModel } from "@/models/AuditLog";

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
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const action = normalizeString(request.nextUrl.searchParams.get("action"));
    const entityType = normalizeString(request.nextUrl.searchParams.get("entityType"));
    const entityId = normalizeString(request.nextUrl.searchParams.get("entityId"));
    const actorId = normalizeString(request.nextUrl.searchParams.get("actorId"));
    const page = normalizePagination(request.nextUrl.searchParams.get("page"), 1, 2000);
    const limit = normalizePagination(request.nextUrl.searchParams.get("limit"), 20, 100);
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    if (action) {
      filter.action = action;
    }

    if (entityType) {
      filter.entityType = entityType;
    }

    if (entityId) {
      if (!mongoose.Types.ObjectId.isValid(entityId)) {
        return NextResponse.json({ error: "entityId is not valid." }, { status: 400 });
      }
      filter.entityId = new mongoose.Types.ObjectId(entityId);
    }

    if (actorId) {
      if (!mongoose.Types.ObjectId.isValid(actorId)) {
        return NextResponse.json({ error: "actorId is not valid." }, { status: 400 });
      }
      filter.actorId = new mongoose.Types.ObjectId(actorId);
    }

    const [logs, total] = await Promise.all([
      AuditLogModel.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLogModel.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: logs.map((log) => ({
        id: log._id.toString(),
        actorId: toId(log.actorId),
        action: log.action,
        entityType: log.entityType,
        entityId: toId(log.entityId),
        before: log.before,
        after: log.after,
        ip: log.ip,
        userAgent: log.userAgent,
        metadata: log.metadata,
        timestamp: log.timestamp,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Failed to fetch audit logs", error);
    return NextResponse.json({ error: "Unable to fetch audit logs." }, { status: 500 });
  }
}