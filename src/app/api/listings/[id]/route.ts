import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { requireStaffRole } from "@/lib/auth/access";
import { recordAuditLog } from "@/lib/audit";
import { connectToDatabase } from "@/lib/mongodb";
import { ListingModel } from "@/models/Listing";
import { PropertyModel } from "@/models/Property";

const LISTING_STATUSES = new Set(["draft", "published", "paused", "archived"]);
const PROPERTY_STATUSES = new Set(["draft", "active", "sold", "rented", "archived"]);

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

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

function normalizeBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    if (value.trim().toLowerCase() === "true") {
      return true;
    }

    if (value.trim().toLowerCase() === "false") {
      return false;
    }
  }

  return undefined;
}

function toListingLookup(identifier: string): Record<string, unknown> {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    return {
      $or: [{ _id: identifier }, { seoSlug: identifier }, { listingCode: identifier.toUpperCase() }],
    };
  }

  return {
    $or: [{ seoSlug: identifier }, { listingCode: identifier.toUpperCase() }],
  };
}

export async function GET(_: Request, context: RouteContext) {
  try {
    await connectToDatabase();

    const { id } = await context.params;
    const identifier = id.trim();

    const listingQuery = toListingLookup(identifier);

    const listing = await ListingModel.findOne(listingQuery).lean();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const property = await PropertyModel.findById(listing.propertyId).lean();

    if (!property) {
      return NextResponse.json({ error: "Property data missing for listing." }, { status: 404 });
    }

    return NextResponse.json({
      data: {
        listing: {
          id: listing._id.toString(),
          listingCode: listing.listingCode,
          seoSlug: listing.seoSlug,
          listingStatus: listing.listingStatus,
          viewCount: listing.viewCount,
          saveCount: listing.saveCount,
          inquiryCount: listing.inquiryCount,
          createdAt: listing.createdAt,
        },
        property: {
          id: property._id.toString(),
          ownerId: property.ownerId.toString(),
          agentId: property.agentId ? property.agentId.toString() : null,
          title: property.title,
          propertyType: property.propertyType,
          purpose: property.purpose,
          price: property.price,
          currency: property.currency,
          address: property.address,
          geo: property.geo,
          areaSqft: property.areaSqft,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          amenities: property.amenities,
          legalInfo: property.legalInfo,
          media: property.media,
          status: property.status,
          verified: property.verified,
          freshnessScore: property.freshnessScore,
          publishedAt: property.publishedAt,
          createdAt: property.createdAt,
          updatedAt: property.updatedAt,
        },
      },
    });
  } catch (error) {
    console.error("Fetch listing detail failed", error);
    return NextResponse.json({ error: "Unable to fetch listing details." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireStaffRole(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    const identifier = id.trim();

    const body = await request.json();

    const listingStatus = normalizeString(body.listingStatus);
    const propertyStatus = normalizeString(body.propertyStatus || body.status);
    const title = normalizeString(body.title);
    const price = normalizeNumber(body.price);
    const freshnessScore = normalizeNumber(body.freshnessScore);
    const verified = normalizeBoolean(body.verified);
    const publishNow = normalizeBoolean(body.publishNow) === true;

    if (listingStatus && !LISTING_STATUSES.has(listingStatus)) {
      return NextResponse.json(
        { error: "listingStatus must be one of: draft, published, paused, archived." },
        { status: 400 },
      );
    }

    if (propertyStatus && !PROPERTY_STATUSES.has(propertyStatus)) {
      return NextResponse.json(
        { error: "propertyStatus must be one of: draft, active, sold, rented, archived." },
        { status: 400 },
      );
    }

    if (title && title.length < 6) {
      return NextResponse.json(
        { error: "title must be at least 6 characters." },
        { status: 400 },
      );
    }

    if (typeof price === "number" && price < 0) {
      return NextResponse.json({ error: "price must be a positive number." }, { status: 400 });
    }

    if (typeof freshnessScore === "number" && (freshnessScore < 0 || freshnessScore > 100)) {
      return NextResponse.json(
        { error: "freshnessScore must be between 0 and 100." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const listing = await ListingModel.findOne(toListingLookup(identifier)).lean();
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const property = await PropertyModel.findById(listing.propertyId).lean();
    if (!property) {
      return NextResponse.json({ error: "Property data missing for listing." }, { status: 404 });
    }

    const listingUpdate: Record<string, unknown> = {};
    const propertyUpdate: Record<string, unknown> = {};

    if (listingStatus) {
      listingUpdate.listingStatus = listingStatus;
    }

    if (propertyStatus) {
      propertyUpdate.status = propertyStatus;
    }

    if (title) {
      propertyUpdate.title = title;
    }

    if (typeof price === "number") {
      propertyUpdate.price = price;
    }

    if (typeof freshnessScore === "number") {
      propertyUpdate.freshnessScore = freshnessScore;
    }

    if (typeof verified === "boolean") {
      propertyUpdate.verified = verified;
    }

    if (publishNow) {
      listingUpdate.listingStatus = "published";
      propertyUpdate.status = "active";
      propertyUpdate.publishedAt = new Date();
    }

    if (Object.keys(listingUpdate).length === 0 && Object.keys(propertyUpdate).length === 0) {
      return NextResponse.json(
        { error: "No valid updatable fields were provided." },
        { status: 400 },
      );
    }

    if (Object.keys(listingUpdate).length > 0) {
      await ListingModel.findByIdAndUpdate(listing._id, listingUpdate, { runValidators: true });
    }

    if (Object.keys(propertyUpdate).length > 0) {
      await PropertyModel.findByIdAndUpdate(property._id, propertyUpdate, { runValidators: true });
    }

    const [updatedListing, updatedProperty] = await Promise.all([
      ListingModel.findById(listing._id).lean(),
      PropertyModel.findById(property._id).lean(),
    ]);

    if (!updatedListing || !updatedProperty) {
      return NextResponse.json({ error: "Unable to load updated listing data." }, { status: 500 });
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "listing.update",
      entityType: "listing",
      entityId: updatedListing._id.toString(),
      before: {
        listingStatus: listing.listingStatus,
        propertyStatus: property.status,
        verified: property.verified,
        price: property.price,
        freshnessScore: property.freshnessScore,
      },
      after: {
        listingStatus: updatedListing.listingStatus,
        propertyStatus: updatedProperty.status,
        verified: updatedProperty.verified,
        price: updatedProperty.price,
        freshnessScore: updatedProperty.freshnessScore,
      },
      request,
    });

    return NextResponse.json({
      message: "Listing updated successfully.",
      data: {
        listing: {
          id: updatedListing._id.toString(),
          listingCode: updatedListing.listingCode,
          seoSlug: updatedListing.seoSlug,
          listingStatus: updatedListing.listingStatus,
          updatedAt: updatedListing.updatedAt,
        },
        property: {
          id: updatedProperty._id.toString(),
          title: updatedProperty.title,
          status: updatedProperty.status,
          verified: updatedProperty.verified,
          price: updatedProperty.price,
          currency: updatedProperty.currency,
          freshnessScore: updatedProperty.freshnessScore,
          updatedAt: updatedProperty.updatedAt,
        },
      },
    });
  } catch (error) {
    console.error("Listing update failed", error);
    return NextResponse.json({ error: "Unable to update listing." }, { status: 500 });
  }
}
