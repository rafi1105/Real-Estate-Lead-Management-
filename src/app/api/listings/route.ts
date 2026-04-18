import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { randomToken, slugify } from "@/lib/strings";
import { ListingModel } from "@/models/Listing";
import { PropertyModel } from "@/models/Property";

const PROPERTY_TYPES = new Set([
  "apartment",
  "villa",
  "house",
  "office",
  "land",
  "shop",
  "warehouse",
  "other",
]);

const PURPOSE_TYPES = new Set(["buy", "rent", "sell"]);

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

export async function GET(request: NextRequest) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(20, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 10)));
    const skip = (page - 1) * limit;

    const [listings, total] = await Promise.all([
      ListingModel.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ListingModel.countDocuments(),
    ]);

    const propertyIds = listings.map((item) => item.propertyId);
    const properties = await PropertyModel.find({ _id: { $in: propertyIds } })
      .select({ title: 1, price: 1, currency: 1, purpose: 1, status: 1, address: 1, verified: 1 })
      .lean();

    const propertyMap = new Map(properties.map((property) => [property._id.toString(), property]));

    return NextResponse.json({
      data: listings.map((listing) => {
        const property = propertyMap.get(listing.propertyId.toString());

        return {
          id: listing._id.toString(),
          listingCode: listing.listingCode,
          seoSlug: listing.seoSlug,
          listingStatus: listing.listingStatus,
          property: property
            ? {
                id: property._id.toString(),
                title: property.title,
                price: property.price,
                currency: property.currency,
                purpose: property.purpose,
                status: property.status,
                city: property.address.city,
                country: property.address.country,
                verified: property.verified,
              }
            : null,
          createdAt: listing.createdAt,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Failed to fetch listings", error);
    return NextResponse.json({ error: "Unable to fetch listings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    const title = normalizeString(body.title);
    const propertyType = normalizeString(body.propertyType);
    const purpose = normalizeString(body.purpose);
    const city = normalizeString(body.address?.city);
    const country = normalizeString(body.address?.country);
    const state = normalizeString(body.address?.state);
    const postalCode = normalizeString(body.address?.postalCode);
    const neighborhood = normalizeString(body.address?.neighborhood);
    const line1 = normalizeString(body.address?.line1);
    const landmark = normalizeString(body.address?.landmark);
    const currency = normalizeString(body.currency) || "USD";
    const price = normalizeNumber(body.price);
    const areaSqft = normalizeNumber(body.areaSqft);
    const bedrooms = normalizeNumber(body.bedrooms);
    const bathrooms = normalizeNumber(body.bathrooms);
    const ownerId = normalizeString(body.ownerId);
    const publishNow = Boolean(body.publishNow);

    const coordinates = Array.isArray(body.geo?.coordinates)
      ? body.geo.coordinates.filter((item: unknown) => typeof item === "number")
      : [];

    const amenities = Array.isArray(body.amenities)
      ? body.amenities
          .filter((item: unknown) => typeof item === "string")
          .map((item: string) => item.trim())
          .filter(Boolean)
      : [];

    const media = Array.isArray(body.media)
      ? body.media
          .filter(
            (item: unknown) =>
              typeof item === "object" && item !== null && typeof (item as { url?: unknown }).url === "string",
          )
          .map((item: { url: string; kind?: string; alt?: string }) => ({
            url: item.url.trim(),
            kind: item.kind || "image",
            alt: typeof item.alt === "string" ? item.alt.trim() : undefined,
          }))
      : [];

    if (!title || title.length < 6) {
      return NextResponse.json(
        { error: "title is required and must be at least 6 characters." },
        { status: 400 },
      );
    }

    if (!PROPERTY_TYPES.has(propertyType)) {
      return NextResponse.json(
        { error: "propertyType must be one of: apartment, villa, house, office, land, shop, warehouse, other." },
        { status: 400 },
      );
    }

    if (!PURPOSE_TYPES.has(purpose)) {
      return NextResponse.json(
        { error: "purpose must be one of: buy, rent, sell." },
        { status: 400 },
      );
    }

    if (typeof price !== "number" || price < 0) {
      return NextResponse.json({ error: "price must be a valid number." }, { status: 400 });
    }

    if (!city || !country) {
      return NextResponse.json(
        { error: "address.city and address.country are required." },
        { status: 400 },
      );
    }

    if (coordinates.length !== 2) {
      return NextResponse.json(
        { error: "geo.coordinates must be [longitude, latitude]." },
        { status: 400 },
      );
    }

    const [longitude, latitude] = coordinates;

    if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
      return NextResponse.json(
        { error: "geo.coordinates values are out of range." },
        { status: 400 },
      );
    }

    let ownerObjectId: mongoose.Types.ObjectId;

    if (ownerId) {
      if (!mongoose.Types.ObjectId.isValid(ownerId)) {
        return NextResponse.json({ error: "ownerId is not valid." }, { status: 400 });
      }

      ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    } else {
      ownerObjectId = new mongoose.Types.ObjectId(auth.session.userId);
    }

    await connectToDatabase();

    const status = publishNow ? "active" : "draft";
    const listingStatus = publishNow ? "published" : "draft";
    const publishedAt = publishNow ? new Date() : undefined;

    const property = await PropertyModel.create({
      ownerId: ownerObjectId,
      agentId: auth.session.userId,
      title,
      propertyType,
      purpose,
      price,
      currency,
      address: {
        line1: line1 || undefined,
        city,
        state: state || undefined,
        country,
        postalCode: postalCode || undefined,
        neighborhood: neighborhood || undefined,
        landmark: landmark || undefined,
      },
      geo: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
      areaSqft,
      bedrooms,
      bathrooms,
      amenities,
      media,
      status,
      verified: false,
      freshnessScore: publishNow ? 100 : 65,
      publishedAt,
    });

    const baseSlug = slugify(title) || "listing";

    const listing = await ListingModel.create({
      propertyId: property._id,
      listingCode: `LST-${Date.now().toString(36).toUpperCase()}-${randomToken(4).toUpperCase()}`,
      seoSlug: `${baseSlug}-${randomToken(8)}`,
      listingStatus,
    });

    return NextResponse.json(
      {
        message: "Listing created successfully.",
        data: {
          listingId: listing._id.toString(),
          propertyId: property._id.toString(),
          listingCode: listing.listingCode,
          seoSlug: listing.seoSlug,
          listingStatus: listing.listingStatus,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create listing failed", error);
    return NextResponse.json({ error: "Unable to create listing." }, { status: 500 });
  }
}
