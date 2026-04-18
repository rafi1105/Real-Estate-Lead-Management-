import { NextResponse } from "next/server";

import { requireRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { OfferModel } from "@/models/Offer";
import { TourModel } from "@/models/Tour";
import { TransactionModel } from "@/models/Transaction";

export async function GET(request: Request) {
  const auth = await requireRole(request, ["brokerAdmin", "superAdmin"]);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const [leadStageCounts, leadInterestCounts, offerStatusCounts, tourStatusCounts, transactionStatusCounts] =
      await Promise.all([
        LeadModel.aggregate([
          {
            $group: {
              _id: "$stage",
              count: { $sum: 1 },
            },
          },
        ]),
        LeadModel.aggregate([
          {
            $group: {
              _id: "$interestType",
              count: { $sum: 1 },
            },
          },
        ]),
        OfferModel.aggregate([
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
              averagePrice: { $avg: "$offeredPrice" },
            },
          },
        ]),
        TourModel.aggregate([
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
            },
          },
        ]),
        TransactionModel.aggregate([
          {
            $group: {
              _id: "$agreementStatus",
              count: { $sum: 1 },
              totalValue: { $sum: "$finalAmount" },
            },
          },
        ]),
      ]);

    const mapCounts = (items: Array<{ _id: string | null; count: number }>) => {
      return items.reduce<Record<string, number>>((accumulator, item) => {
        if (item._id) {
          accumulator[item._id] = item.count;
        }
        return accumulator;
      }, {});
    };

    const offerSummary = offerStatusCounts.reduce<Record<string, { count: number; averagePrice: number }>>(
      (accumulator, item) => {
        if (item._id) {
          accumulator[item._id] = {
            count: item.count,
            averagePrice: Number((item.averagePrice || 0).toFixed(2)),
          };
        }

        return accumulator;
      },
      {},
    );

    const transactionSummary = transactionStatusCounts.reduce<
      Record<string, { count: number; totalValue: number }>
    >((accumulator, item) => {
      if (item._id) {
        accumulator[item._id] = {
          count: item.count,
          totalValue: Number((item.totalValue || 0).toFixed(2)),
        };
      }

      return accumulator;
    }, {});

    return NextResponse.json({
      data: {
        generatedAt: new Date().toISOString(),
        leadStageCounts: mapCounts(leadStageCounts),
        leadInterestCounts: mapCounts(leadInterestCounts),
        offerStatusSummary: offerSummary,
        tourStatusCounts: mapCounts(tourStatusCounts),
        transactionStatusSummary: transactionSummary,
      },
    });
  } catch (error) {
    console.error("Pipeline report failed", error);
    return NextResponse.json({ error: "Unable to generate pipeline report." }, { status: 500 });
  }
}
