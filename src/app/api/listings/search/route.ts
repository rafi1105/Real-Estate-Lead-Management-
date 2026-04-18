import { NextRequest, NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";
import { PropertyModel } from "@/models/Property";

const ALLOWED_PURPOSES = new Set(["buy", "rent", "sell"]);
const ALLOWED_TYPES = new Set([
  "apartment",
  "villa",
  "house",
  "office",
  "land",
  "shop",
  "warehouse",
  "other",
]);

function toNumber(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return undefined;
  }

  return parsed;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toBoolean(value: string | null): boolean | undefined {
  if (!value) {
    return undefined;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  return undefined;
}

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const params = request.nextUrl.searchParams;
    const page = Math.max(1, Math.floor(toNumber(params.get("page")) || 1));
    const limit = Math.min(24, Math.max(1, Math.floor(toNumber(params.get("limit")) || 12)));
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {
      status: "active",
    };

    const q = params.get("q")?.trim();
    if (q) {
      const safe = escapeRegex(q);

      query.$or = [
        { title: { $regex: safe, $options: "i" } },
        { "address.neighborhood": { $regex: safe, $options: "i" } },
        { "address.landmark": { $regex: safe, $options: "i" } },
      ];
    }

    const city = params.get("city")?.trim();
    if (city) {
      query["address.city"] = { $regex: `^${escapeRegex(city)}$`, $options: "i" };
    }

    const purpose = params.get("purpose")?.trim();
    if (purpose && ALLOWED_PURPOSES.has(purpose)) {
      query.purpose = purpose;
    }

    const propertyType = params.get("propertyType")?.trim();
    if (propertyType && ALLOWED_TYPES.has(propertyType)) {
      query.propertyType = propertyType;
    }

    const minPrice = toNumber(params.get("minPrice"));
    const maxPrice = toNumber(params.get("maxPrice"));
    if (typeof minPrice === "number" || typeof maxPrice === "number") {
      const price: { $gte?: number; $lte?: number } = {};

      if (typeof minPrice === "number") {
        price.$gte = minPrice;
      }

      if (typeof maxPrice === "number") {
        price.$lte = maxPrice;
      }

      query.price = price;
    }

    const bedrooms = toNumber(params.get("bedrooms"));
    if (typeof bedrooms === "number") {
      query.bedrooms = { $gte: bedrooms };
    }

    const bathrooms = toNumber(params.get("bathrooms"));
    if (typeof bathrooms === "number") {
      query.bathrooms = { $gte: bathrooms };
    }

    const verified = toBoolean(params.get("verified"));
    if (typeof verified === "boolean") {
      query.verified = verified;
    }

    const [items, total] = await Promise.all([
      PropertyModel.find(query)
        .sort({ verified: -1, freshnessScore: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select({
          title: 1,
          price: 1,
          currency: 1,
          purpose: 1,
          propertyType: 1,
          bedrooms: 1,
          bathrooms: 1,
          areaSqft: 1,
          amenities: 1,
          media: { $slice: 1 },
          address: 1,
          verified: 1,
          freshnessScore: 1,
          createdAt: 1,
        })
        .lean(),
      PropertyModel.countDocuments(query),
    ]);

    const data = items.map((item) => ({
      id: item._id.toString(),
      title: item.title,
      price: item.price,
      currency: item.currency,
      purpose: item.purpose,
      propertyType: item.propertyType,
      bedrooms: item.bedrooms,
      bathrooms: item.bathrooms,
      areaSqft: item.areaSqft,
      amenities: item.amenities,
      media: item.media,
      city: item.address.city,
      neighborhood: item.address.neighborhood,
      country: item.address.country,
      verified: item.verified,
      freshnessScore: item.freshnessScore,
      createdAt: item.createdAt,
    }));

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Listing search failed", error);

    return NextResponse.json(
      {
        error: "Unable to fetch listings right now.",
      },
      { status: 500 },
    );
  }
}
