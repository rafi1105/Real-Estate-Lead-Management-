import mongoose from "mongoose";

import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { NotificationModel } from "@/models/Notification";
import { UserModel } from "@/models/User";

type LeadSlaRunOptions = {
  actorId?: string;
  request?: Request;
  slaMinutes?: number;
  escalationMinutes?: number;
};

export type LeadSlaRunResult = {
  scanned: number;
  warnedLeadCount: number;
  escalatedLeadCount: number;
  notificationsSent: number;
  leadUpdates: number;
  slaMinutes: number;
  escalationMinutes: number;
};

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.floor(parsed);
}

async function notificationRecentlySent(input: {
  userId: string;
  signature: string;
  dedupeWindowMinutes: number;
}): Promise<boolean> {
  const exists = await NotificationModel.exists({
    userId: new mongoose.Types.ObjectId(input.userId),
    "payload.signature": input.signature,
    createdAt: {
      $gte: new Date(Date.now() - input.dedupeWindowMinutes * 60 * 1000),
    },
  });

  return Boolean(exists);
}

export async function runLeadSlaAutomation(options?: LeadSlaRunOptions): Promise<LeadSlaRunResult> {
  await connectToDatabase();

  const slaMinutes = options?.slaMinutes || parsePositiveInt(process.env.LEAD_RESPONSE_SLA_MINUTES, 30);
  const escalationMinutes =
    options?.escalationMinutes ||
    parsePositiveInt(process.env.LEAD_RESPONSE_ESCALATION_MINUTES, Math.max(slaMinutes * 2, 60));
  const dedupeWindowMinutes = parsePositiveInt(process.env.LEAD_SLA_DEDUPE_MINUTES, 180);

  const now = Date.now();
  const warningCutoff = new Date(now - slaMinutes * 60 * 1000);
  const escalationCutoff = new Date(now - escalationMinutes * 60 * 1000);

  const overdueLeads = await LeadModel.find({
    stage: "new",
    createdAt: { $lte: warningCutoff },
    $or: [{ lastContactAt: { $exists: false } }, { lastContactAt: null }],
  })
    .select({
      assignedAgentId: 1,
      contact: 1,
      source: 1,
      stage: 1,
      createdAt: 1,
      tags: 1,
    })
    .limit(1000)
    .lean();

  if (overdueLeads.length === 0) {
    return {
      scanned: 0,
      warnedLeadCount: 0,
      escalatedLeadCount: 0,
      notificationsSent: 0,
      leadUpdates: 0,
      slaMinutes,
      escalationMinutes,
    };
  }

  const admins = await UserModel.find({
    role: { $in: ["brokerAdmin", "superAdmin"] },
    status: "active",
  })
    .select({ _id: 1 })
    .lean();

  const adminIds = admins.map((admin) => admin._id.toString());

  let warnedLeadCount = 0;
  let escalatedLeadCount = 0;
  let notificationsSent = 0;
  let leadUpdates = 0;

  for (const lead of overdueLeads) {
    const leadId = lead._id.toString();
    const minutesWaiting = Math.floor((now - lead.createdAt.getTime()) / 60000);
    const escalated = lead.createdAt <= escalationCutoff;

    if (escalated) {
      escalatedLeadCount += 1;
    } else {
      warnedLeadCount += 1;
    }

    const recipients: string[] = [];

    if (lead.assignedAgentId) {
      recipients.push(lead.assignedAgentId.toString());
    }

    if (escalated || recipients.length === 0) {
      recipients.push(...adminIds);
    }

    const uniqueRecipients = [...new Set(recipients)].filter((recipientId) =>
      mongoose.Types.ObjectId.isValid(recipientId),
    );

    for (const userId of uniqueRecipients) {
      const signature = `lead-sla-${escalated ? "escalation" : "warning"}-${leadId}-${userId}`;
      const alreadySent = await notificationRecentlySent({
        userId,
        signature,
        dedupeWindowMinutes,
      });

      if (alreadySent) {
        continue;
      }

      await NotificationModel.create({
        userId: new mongoose.Types.ObjectId(userId),
        channel: "inApp",
        title: escalated ? "Lead response SLA escalated" : "Lead response SLA warning",
        payload: {
          signature,
          leadId,
          stage: lead.stage,
          contactName: lead.contact?.fullName || "Unknown",
          source: lead.source,
          minutesWaiting,
          escalated,
        },
        read: false,
      });
      notificationsSent += 1;
    }

    const nextFollowUpAt = new Date(now + (escalated ? 10 : 20) * 60 * 1000);
    const updateResult = await LeadModel.updateOne(
      { _id: lead._id },
      {
        $set: { nextFollowUpAt },
        $addToSet: {
          tags: escalated ? "slaEscalated" : "slaWarning",
        },
      },
    );

    if (updateResult.modifiedCount) {
      leadUpdates += 1;
    }
  }

  if (options?.actorId && mongoose.Types.ObjectId.isValid(options.actorId)) {
    await recordAuditLog({
      actorId: options.actorId,
      action: "lead.sla.run",
      entityType: "lead",
      after: {
        scanned: overdueLeads.length,
        warnedLeadCount,
        escalatedLeadCount,
        notificationsSent,
        leadUpdates,
        slaMinutes,
        escalationMinutes,
      },
      request: options.request,
    });
  }

  return {
    scanned: overdueLeads.length,
    warnedLeadCount,
    escalatedLeadCount,
    notificationsSent,
    leadUpdates,
    slaMinutes,
    escalationMinutes,
  };
}