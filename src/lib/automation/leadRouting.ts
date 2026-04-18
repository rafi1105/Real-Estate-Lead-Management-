import mongoose from "mongoose";

import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { NotificationModel } from "@/models/Notification";
import { ProfileModel } from "@/models/Profile";
import { PropertyModel } from "@/models/Property";
import { UserModel } from "@/models/User";

export const OPEN_LEAD_STAGES = [
  "new",
  "contacted",
  "qualified",
  "tourPlanned",
  "offerSent",
  "negotiation",
] as const;

type RoutingState = {
  activeAgents: Array<{
    id: string;
    email: string;
  }>;
  profileLocationsByAgent: Map<string, string[]>;
  openLoadByAgent: Map<string, number>;
  lastAssignedAtByAgent: Map<string, Date | null>;
};

type SelectAgentInput = {
  preferredLocation?: string;
  propertyId?: string;
  state?: RoutingState;
};

export type LeadRoutingResult = {
  agentId: string;
  agentEmail: string;
  reason: string;
  locationMatched: boolean;
  openLeadLoad: number;
  locationHints: string[];
};

export type LeadRoutingBatchResult = {
  scanned: number;
  assigned: number;
  skipped: number;
  notificationsSent: number;
};

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function normalizeLocationValue(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s,-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getLocationTokens(value: string): string[] {
  const normalized = normalizeLocationValue(value);
  if (!normalized) {
    return [];
  }

  return normalized
    .split(/[\s,/-]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3);
}

function hasLocationMatch(agentLocations: string[], locationHints: string[]): boolean {
  if (locationHints.length === 0 || agentLocations.length === 0) {
    return false;
  }

  const normalizedAgentLocations = agentLocations.map((item) => normalizeLocationValue(item));
  const hintTokens = locationHints.flatMap((hint) => getLocationTokens(hint));

  return hintTokens.some((hint) =>
    normalizedAgentLocations.some(
      (location) => location.includes(hint) || hint.includes(location),
    ),
  );
}

async function buildRoutingState(): Promise<RoutingState> {
  await connectToDatabase();

  const activeAgents = await UserModel.find({ role: "agent", status: "active" })
    .select({ email: 1 })
    .lean();

  const agentIds = activeAgents.map((agent) => new mongoose.Types.ObjectId(agent._id));

  const [profiles, openLeadLoad] = await Promise.all([
    ProfileModel.find({ userId: { $in: agentIds } })
      .select({ userId: 1, preferredLocations: 1 })
      .lean(),
    LeadModel.aggregate([
      {
        $match: {
          assignedAgentId: { $in: agentIds },
          stage: {
            $in: OPEN_LEAD_STAGES,
          },
        },
      },
      {
        $group: {
          _id: "$assignedAgentId",
          count: { $sum: 1 },
          lastAssignedAt: { $max: "$createdAt" },
        },
      },
    ]),
  ]);

  const profileLocationsByAgent = new Map<string, string[]>();
  for (const profile of profiles) {
    profileLocationsByAgent.set(
      profile.userId.toString(),
      Array.isArray(profile.preferredLocations)
        ? profile.preferredLocations.filter((location) => typeof location === "string")
        : [],
    );
  }

  const openLoadByAgent = new Map<string, number>();
  const lastAssignedAtByAgent = new Map<string, Date | null>();

  for (const bucket of openLeadLoad) {
    if (!bucket?._id) {
      continue;
    }

    const key = String(bucket._id);
    openLoadByAgent.set(key, typeof bucket.count === "number" ? bucket.count : 0);
    lastAssignedAtByAgent.set(
      key,
      bucket.lastAssignedAt instanceof Date ? bucket.lastAssignedAt : null,
    );
  }

  return {
    activeAgents: activeAgents.map((agent) => ({
      id: agent._id.toString(),
      email: agent.email,
    })),
    profileLocationsByAgent,
    openLoadByAgent,
    lastAssignedAtByAgent,
  };
}

async function getLocationHints(input: {
  preferredLocation?: string;
  propertyId?: string;
}): Promise<string[]> {
  const hints: string[] = [];

  if (input.preferredLocation) {
    hints.push(input.preferredLocation);
  }

  if (input.propertyId && mongoose.Types.ObjectId.isValid(input.propertyId)) {
    const property = await PropertyModel.findById(input.propertyId)
      .select({ address: 1 })
      .lean();

    if (property?.address?.neighborhood) {
      hints.push(property.address.neighborhood);
    }

    if (property?.address?.city) {
      hints.push(property.address.city);
    }
  }

  return hints
    .map((hint) => normalizeString(hint))
    .filter(Boolean)
    .filter((hint, index, all) => all.findIndex((item) => item.toLowerCase() === hint.toLowerCase()) === index);
}

export async function selectAgentForLead(input: SelectAgentInput): Promise<LeadRoutingResult | null> {
  const state = input.state || (await buildRoutingState());

  if (state.activeAgents.length === 0) {
    return null;
  }

  const locationHints = await getLocationHints({
    preferredLocation: input.preferredLocation,
    propertyId: input.propertyId,
  });

  const ranked = state.activeAgents
    .map((agent) => {
      const agentLocations = state.profileLocationsByAgent.get(agent.id) || [];
      const locationMatched = hasLocationMatch(agentLocations, locationHints);

      return {
        id: agent.id,
        email: agent.email,
        locationMatched,
        openLoad: state.openLoadByAgent.get(agent.id) || 0,
        lastAssignedAt: state.lastAssignedAtByAgent.get(agent.id) || null,
      };
    })
    .sort((left, right) => {
      if (left.locationMatched !== right.locationMatched) {
        return left.locationMatched ? -1 : 1;
      }

      if (left.openLoad !== right.openLoad) {
        return left.openLoad - right.openLoad;
      }

      const leftTime = left.lastAssignedAt ? left.lastAssignedAt.getTime() : 0;
      const rightTime = right.lastAssignedAt ? right.lastAssignedAt.getTime() : 0;

      if (leftTime !== rightTime) {
        return leftTime - rightTime;
      }

      return left.email.localeCompare(right.email);
    });

  const winner = ranked[0];

  if (!winner) {
    return null;
  }

  return {
    agentId: winner.id,
    agentEmail: winner.email,
    reason: winner.locationMatched
      ? "Matched by preferred location and current workload."
      : "Assigned by lowest current workload among active agents.",
    locationMatched: winner.locationMatched,
    openLeadLoad: winner.openLoad,
    locationHints,
  };
}

export async function routeUnassignedLeads(options?: {
  limit?: number;
  actorId?: string;
  request?: Request;
}): Promise<LeadRoutingBatchResult> {
  const limit = Math.max(1, Math.min(500, Math.floor(options?.limit || 100)));

  await connectToDatabase();

  const state = await buildRoutingState();

  if (state.activeAgents.length === 0) {
    return {
      scanned: 0,
      assigned: 0,
      skipped: 0,
      notificationsSent: 0,
    };
  }

  const unassignedLeads = await LeadModel.find({
    assignedAgentId: { $exists: false },
    stage: { $in: OPEN_LEAD_STAGES },
  })
    .sort({ createdAt: 1 })
    .limit(limit)
    .select({ preferredLocation: 1, propertyId: 1, contact: 1, stage: 1, tags: 1 })
    .lean();

  let assigned = 0;
  let skipped = 0;
  let notificationsSent = 0;

  for (const lead of unassignedLeads) {
    const routing = await selectAgentForLead({
      preferredLocation: normalizeString(lead.preferredLocation),
      propertyId: lead.propertyId ? lead.propertyId.toString() : undefined,
      state,
    });

    if (!routing) {
      skipped += 1;
      continue;
    }

    const updateResult = await LeadModel.updateOne(
      {
        _id: lead._id,
        $or: [{ assignedAgentId: { $exists: false } }, { assignedAgentId: null }],
      },
      {
        $set: {
          assignedAgentId: new mongoose.Types.ObjectId(routing.agentId),
          nextFollowUpAt: new Date(Date.now() + 30 * 60 * 1000),
        },
        $addToSet: {
          tags: "autoAssigned",
        },
      },
    );

    if (!updateResult.modifiedCount) {
      skipped += 1;
      continue;
    }

    assigned += 1;

    state.openLoadByAgent.set(
      routing.agentId,
      (state.openLoadByAgent.get(routing.agentId) || 0) + 1,
    );
    state.lastAssignedAtByAgent.set(routing.agentId, new Date());

    await NotificationModel.create({
      userId: routing.agentId,
      channel: "inApp",
      title: "A new lead has been auto-assigned to you.",
      payload: {
        leadId: lead._id.toString(),
        stage: lead.stage,
        fullName: lead.contact?.fullName || "Unknown",
        routingReason: routing.reason,
      },
      read: false,
    });
    notificationsSent += 1;
  }

  if (options?.actorId && mongoose.Types.ObjectId.isValid(options.actorId)) {
    await recordAuditLog({
      actorId: options.actorId,
      action: "lead.routing.run",
      entityType: "lead",
      after: {
        scanned: unassignedLeads.length,
        assigned,
        skipped,
        notificationsSent,
      },
      request: options.request,
    });
  }

  return {
    scanned: unassignedLeads.length,
    assigned,
    skipped,
    notificationsSent,
  };
}