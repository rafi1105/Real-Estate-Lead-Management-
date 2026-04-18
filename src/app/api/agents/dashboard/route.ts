import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";

function roundNumber(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export async function GET(request: NextRequest) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const agentIdParam = request.nextUrl.searchParams.get("agentId")?.trim();
    const isAgent = auth.session.role === "agent";

    let scopedAgentId: string | undefined;

    if (isAgent) {
      scopedAgentId = auth.session.userId;
    } else if (agentIdParam && mongoose.Types.ObjectId.isValid(agentIdParam)) {
      scopedAgentId = agentIdParam;
    }

    const leadMatch: Record<string, unknown> = {};

    if (scopedAgentId) {
      leadMatch.assignedAgentId = new mongoose.Types.ObjectId(scopedAgentId);
    }

    const [totalLeads, stageBuckets, upcomingFollowUps, slaAggregate] = await Promise.all([
      LeadModel.countDocuments(leadMatch),
      LeadModel.aggregate([
        {
          $match: leadMatch,
        },
        {
          $group: {
            _id: "$stage",
            count: { $sum: 1 },
          },
        },
      ]),
      LeadModel.find({
        ...leadMatch,
        nextFollowUpAt: { $gte: new Date() },
      })
        .sort({ nextFollowUpAt: 1 })
        .limit(6)
        .select({
          contact: 1,
          stage: 1,
          nextFollowUpAt: 1,
          score: 1,
          interestType: 1,
        })
        .lean(),
      LeadModel.aggregate([
        {
          $match: {
            ...leadMatch,
            lastContactAt: { $exists: true, $ne: null },
          },
        },
        {
          $project: {
            responseMinutes: {
              $divide: [{ $subtract: ["$lastContactAt", "$createdAt"] }, 60000],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgResponseMinutes: { $avg: "$responseMinutes" },
          },
        },
      ]),
    ]);

    const stageCounts = stageBuckets.reduce<Record<string, number>>((accumulator, bucket) => {
      if (typeof bucket._id === "string") {
        accumulator[bucket._id] = bucket.count;
      }

      return accumulator;
    }, {});

    const offersInPipeline = (stageCounts.offerSent || 0) + (stageCounts.negotiation || 0);
    const toursScheduled = stageCounts.tourPlanned || 0;
    const avgResponseSlaMinutes = slaAggregate[0]?.avgResponseMinutes || 0;

    return NextResponse.json({
      data: {
        scope: scopedAgentId ? "agent" : "team",
        scopedAgentId: scopedAgentId || null,
        kpis: {
          totalLeads,
          toursScheduled,
          offersInPipeline,
          avgResponseSlaMinutes: roundNumber(avgResponseSlaMinutes, 1),
        },
        stageCounts,
        upcomingFollowUps: upcomingFollowUps.map((lead) => ({
          id: lead._id.toString(),
          fullName: lead.contact?.fullName || "Unknown",
          email: lead.contact?.email || "",
          stage: lead.stage,
          score: lead.score,
          interestType: lead.interestType,
          nextFollowUpAt: lead.nextFollowUpAt,
        })),
      },
    });
  } catch (error) {
    console.error("Failed to fetch agent dashboard", error);
    return NextResponse.json({ error: "Unable to fetch dashboard data." }, { status: 500 });
  }
}
