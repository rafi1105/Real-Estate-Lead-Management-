import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/mongodb";
import { AuditLogModel } from "@/models/AuditLog";

type RecordAuditLogInput = {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  request?: Request;
  metadata?: Record<string, unknown>;
};

function resolveIpAddress(request?: Request): string | undefined {
  if (!request) {
    return undefined;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || undefined;
}

export async function recordAuditLog(input: RecordAuditLogInput): Promise<void> {
  if (
    !input.actorId ||
    !input.action ||
    !input.entityType ||
    !mongoose.Types.ObjectId.isValid(input.actorId)
  ) {
    return;
  }

  try {
    await connectToDatabase();

    const payload: Record<string, unknown> = {
      actorId: new mongoose.Types.ObjectId(input.actorId),
      action: input.action,
      entityType: input.entityType,
      before: input.before,
      after: input.after,
      metadata: input.metadata,
      ip: resolveIpAddress(input.request),
      userAgent: input.request?.headers.get("user-agent") || undefined,
      timestamp: new Date(),
    };

    if (input.entityId && mongoose.Types.ObjectId.isValid(input.entityId)) {
      payload.entityId = new mongoose.Types.ObjectId(input.entityId);
    }

    await AuditLogModel.create(payload);
  } catch (error) {
    console.error("Audit log write failed", error);
  }
}
