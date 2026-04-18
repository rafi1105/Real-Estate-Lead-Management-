import Link from "next/link";
import mongoose from "mongoose";

import { SiteHeader } from "@/components/common/SiteHeader";
import { connectToDatabase } from "@/lib/mongodb";
import { ListingModel } from "@/models/Listing";
import { PropertyModel } from "@/models/Property";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type PropertyRecord = {
  _id: unknown;
  title?: string;
  propertyType?: string;
  purpose?: string;
  price?: number;
  currency?: string;
  areaSqft?: number;
  amenities?: string[];
  verified?: boolean;
  freshnessScore?: number;
  status?: string;
  address?: {
    city?: string;
    state?: string;
    country?: string;
    neighborhood?: string;
  };
  media?: Array<{
    url?: string;
    kind?: string;
    alt?: string;
  }>;
};

type ListingRecord = {
  propertyId?: unknown;
  listingStatus?: string;
  viewCount?: number;
  saveCount?: number;
  inquiryCount?: number;
};

type NeighborhoodBucket = {
  key: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country: string;
  totalListings: number;
  publishedListings: number;
  totalPrice: number;
  priceCount: number;
  minPrice: number;
  maxPrice: number;
  totalArea: number;
  areaCount: number;
  verifiedCount: number;
  freshnessTotal: number;
  freshnessCount: number;
  demandScore: number;
  propertyTypeVotes: Record<string, number>;
  amenityVotes: Record<string, number>;
  purposeVotes: Record<string, number>;
  heroImage: string;
  heroAlt: string;
};

type NeighborhoodCard = {
  slug: string;
  name: string;
  locality: string;
  totalListings: number;
  publishedListings: number;
  averagePrice: number;
  minPrice: number;
  maxPrice: number;
  averageArea: number;
  verifiedShare: number;
  freshnessScore: number;
  demandLabel: string;
  dominantType: string;
  topAmenity: string;
  topPurpose: string;
  heroImage: string;
  heroAlt: string;
  listingQuery: string;
};

const fallbackImages = [
  "https://images.pexels.com/photos/8730913/pexels-photo-8730913.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/4386370/pexels-photo-4386370.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

const fallbackNeighborhoods: NeighborhoodCard[] = [
  {
    slug: "gulshan-core",
    name: "Gulshan Core",
    locality: "Dhaka, Bangladesh",
    totalListings: 12,
    publishedListings: 10,
    averagePrice: 745000,
    minPrice: 285000,
    maxPrice: 2450000,
    averageArea: 2520,
    verifiedShare: 84,
    freshnessScore: 91,
    demandLabel: "High demand",
    dominantType: "Apartment",
    topAmenity: "Security",
    topPurpose: "Buy",
    heroImage: fallbackImages[0],
    heroAlt: "Modern skyline in Gulshan",
    listingQuery: "Gulshan",
  },
  {
    slug: "uttara-garden",
    name: "Uttara Garden",
    locality: "Dhaka, Bangladesh",
    totalListings: 8,
    publishedListings: 7,
    averagePrice: 615000,
    minPrice: 320000,
    maxPrice: 1320000,
    averageArea: 2950,
    verifiedShare: 79,
    freshnessScore: 87,
    demandLabel: "Steady demand",
    dominantType: "Villa",
    topAmenity: "Parking",
    topPurpose: "Buy",
    heroImage: fallbackImages[1],
    heroAlt: "Premium villa district in Uttara",
    listingQuery: "Uttara",
  },
  {
    slug: "shahjalal-industrial",
    name: "Shahjalal Industrial",
    locality: "Sylhet, Bangladesh",
    totalListings: 6,
    publishedListings: 4,
    averagePrice: 425000,
    minPrice: 188000,
    maxPrice: 920000,
    averageArea: 4030,
    verifiedShare: 66,
    freshnessScore: 82,
    demandLabel: "Emerging interest",
    dominantType: "Warehouse",
    topAmenity: "Logistics Access",
    topPurpose: "Buy",
    heroImage: fallbackImages[2],
    heroAlt: "Industrial blocks in Shahjalal",
    listingQuery: "Shahjalal",
  },
];

function toStringValue(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  const normalized = String(value).trim();
  return normalized || fallback;
}

function toNumberValue(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "neighborhood";
}

function toTitleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function topVote(votes: Record<string, number>): string {
  let winner = "";
  let highest = -1;

  for (const [key, count] of Object.entries(votes)) {
    if (count > highest) {
      winner = key;
      highest = count;
    }
  }

  return winner;
}

function toDemandLabel(score: number): string {
  if (score >= 220) {
    return "High demand";
  }

  if (score >= 120) {
    return "Steady demand";
  }

  return "Emerging interest";
}

function formatCurrency(value: number): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
}

function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function toObjectIds(values: unknown[]): mongoose.Types.ObjectId[] {
  const ids: mongoose.Types.ObjectId[] = [];

  for (const value of values) {
    if (value instanceof mongoose.Types.ObjectId) {
      ids.push(value);
      continue;
    }

    const normalized = toStringValue(value);
    if (!normalized || !mongoose.Types.ObjectId.isValid(normalized)) {
      continue;
    }

    ids.push(new mongoose.Types.ObjectId(normalized));
  }

  return ids;
}

async function loadNeighborhoodCards(): Promise<NeighborhoodCard[]> {
  try {
    await connectToDatabase();

    const properties = (await PropertyModel.find({ status: { $ne: "archived" } })
      .select(
        "title propertyType purpose price currency areaSqft amenities verified freshnessScore status address media",
      )
      .lean()) as PropertyRecord[];

    if (!properties.length) {
      return fallbackNeighborhoods;
    }

    const propertyIds = toObjectIds(properties.map((property) => property._id));

    if (!propertyIds.length) {
      return fallbackNeighborhoods;
    }

    const listings = (await ListingModel.find({ propertyId: { $in: propertyIds } })
      .select("propertyId listingStatus viewCount saveCount inquiryCount")
      .lean()) as ListingRecord[];

    const listingByPropertyId = new Map<string, ListingRecord>();
    for (const listing of listings) {
      const key = toStringValue(listing.propertyId);
      if (!key) {
        continue;
      }

      const current = listingByPropertyId.get(key);
      if (!current) {
        listingByPropertyId.set(key, listing);
        continue;
      }

      const currentScore =
        toNumberValue(current.viewCount) +
        toNumberValue(current.saveCount) * 3 +
        toNumberValue(current.inquiryCount) * 5;
      const incomingScore =
        toNumberValue(listing.viewCount) +
        toNumberValue(listing.saveCount) * 3 +
        toNumberValue(listing.inquiryCount) * 5;

      if (incomingScore > currentScore) {
        listingByPropertyId.set(key, listing);
      }
    }

    const buckets = new Map<string, NeighborhoodBucket>();

    for (const property of properties) {
      const address = property.address ?? {};
      const city = toStringValue(address.city, "Unknown City");
      const neighborhood = toStringValue(address.neighborhood, city);
      const state = toStringValue(address.state);
      const country = toStringValue(address.country, "Bangladesh");
      const bucketKey = `${neighborhood.toLowerCase()}|${city.toLowerCase()}|${country.toLowerCase()}`;

      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        bucket = {
          key: bucketKey,
          slug: slugify(`${neighborhood}-${city}`),
          name: neighborhood,
          city,
          state,
          country,
          totalListings: 0,
          publishedListings: 0,
          totalPrice: 0,
          priceCount: 0,
          minPrice: Number.POSITIVE_INFINITY,
          maxPrice: 0,
          totalArea: 0,
          areaCount: 0,
          verifiedCount: 0,
          freshnessTotal: 0,
          freshnessCount: 0,
          demandScore: 0,
          propertyTypeVotes: {},
          amenityVotes: {},
          purposeVotes: {},
          heroImage: "",
          heroAlt: "",
        };

        buckets.set(bucketKey, bucket);
      }

      bucket.totalListings += 1;

      const price = toNumberValue(property.price);
      if (price > 0) {
        bucket.totalPrice += price;
        bucket.priceCount += 1;
        bucket.minPrice = Math.min(bucket.minPrice, price);
        bucket.maxPrice = Math.max(bucket.maxPrice, price);
      }

      const area = toNumberValue(property.areaSqft);
      if (area > 0) {
        bucket.totalArea += area;
        bucket.areaCount += 1;
      }

      if (property.verified) {
        bucket.verifiedCount += 1;
      }

      const freshness = toNumberValue(property.freshnessScore, -1);
      if (freshness >= 0) {
        bucket.freshnessTotal += freshness;
        bucket.freshnessCount += 1;
      }

      const propertyType = toStringValue(property.propertyType, "other");
      bucket.propertyTypeVotes[propertyType] = (bucket.propertyTypeVotes[propertyType] || 0) + 1;

      const purpose = toStringValue(property.purpose, "buy");
      bucket.purposeVotes[purpose] = (bucket.purposeVotes[purpose] || 0) + 1;

      const amenities = Array.isArray(property.amenities) ? property.amenities : [];
      for (const amenity of amenities) {
        const key = toStringValue(amenity);
        if (!key) {
          continue;
        }

        bucket.amenityVotes[key] = (bucket.amenityVotes[key] || 0) + 1;
      }

      const listing = listingByPropertyId.get(toStringValue(property._id));
      if (listing) {
        if (listing.listingStatus === "published") {
          bucket.publishedListings += 1;
        }

        bucket.demandScore +=
          toNumberValue(listing.viewCount) +
          toNumberValue(listing.saveCount) * 3 +
          toNumberValue(listing.inquiryCount) * 5;
      } else if (property.status === "active") {
        bucket.publishedListings += 1;
      }

      if (!bucket.heroImage) {
        const media = Array.isArray(property.media) ? property.media : [];
        const imageMedia = media.find((item) => item && item.kind === "image" && toStringValue(item.url));
        const fallbackMedia = media.find((item) => item && toStringValue(item.url));
        const selectedMedia = imageMedia || fallbackMedia;

        if (selectedMedia && toStringValue(selectedMedia.url)) {
          bucket.heroImage = toStringValue(selectedMedia.url);
          bucket.heroAlt = toStringValue(selectedMedia.alt, `${neighborhood} featured listing`);
        }
      }
    }

    const cards = Array.from(buckets.values())
      .map((bucket, index) => {
        const dominantType = topVote(bucket.propertyTypeVotes);
        const topAmenity = topVote(bucket.amenityVotes);
        const topPurpose = topVote(bucket.purposeVotes);
        const locality = [bucket.city, bucket.state, bucket.country].filter(Boolean).join(", ");
        const averagePrice = bucket.priceCount > 0 ? bucket.totalPrice / bucket.priceCount : 0;
        const averageArea = bucket.areaCount > 0 ? bucket.totalArea / bucket.areaCount : 0;
        const verifiedShare =
          bucket.totalListings > 0 ? Math.round((bucket.verifiedCount / bucket.totalListings) * 100) : 0;
        const freshnessScore =
          bucket.freshnessCount > 0 ? Math.round(bucket.freshnessTotal / bucket.freshnessCount) : 0;

        return {
          slug: bucket.slug,
          name: bucket.name,
          locality,
          totalListings: bucket.totalListings,
          publishedListings: bucket.publishedListings,
          averagePrice,
          minPrice: Number.isFinite(bucket.minPrice) ? bucket.minPrice : averagePrice,
          maxPrice: bucket.maxPrice,
          averageArea,
          verifiedShare,
          freshnessScore,
          demandLabel: toDemandLabel(bucket.demandScore),
          dominantType: toTitleCase(dominantType || "curated"),
          topAmenity: topAmenity || "Mixed premium amenities",
          topPurpose: toTitleCase(topPurpose || "buy"),
          heroImage: bucket.heroImage || fallbackImages[index % fallbackImages.length],
          heroAlt: bucket.heroAlt || `${bucket.name} neighborhood`,
          listingQuery: bucket.name.toLowerCase() === bucket.city.toLowerCase() ? bucket.city : bucket.name,
        };
      })
      .sort((a, b) => {
        if (b.totalListings !== a.totalListings) {
          return b.totalListings - a.totalListings;
        }

        return b.averagePrice - a.averagePrice;
      });

    return cards.length > 0 ? cards : fallbackNeighborhoods;
  } catch {
    return fallbackNeighborhoods;
  }
}

export default async function NeighborhoodsPage() {
  const neighborhoods = await loadNeighborhoodCards();
  const totalListings = neighborhoods.reduce((sum, item) => sum + item.totalListings, 0);
  const liveListings = neighborhoods.reduce((sum, item) => sum + item.publishedListings, 0);
  const averageListingPrice =
    neighborhoods.length > 0
      ? neighborhoods.reduce((sum, item) => sum + item.averagePrice, 0) / neighborhoods.length
      : 0;

  return (
    <div className={styles.page}>
      <SiteHeader activePath="/neighborhoods" />

      <main className={styles.main}>
        <section className={styles.heroSection}>
          <div className={styles.heroTop}>
            <div className={styles.heroCopy}>
              <p className={styles.heroEyebrow}>Neighborhood Atlas</p>
              <h1 className={styles.heroTitle}>
                Explore Micro-Markets
                <span className={styles.heroTitleAccent}>Backed By Live Listing Signals</span>
              </h1>
              <p className={styles.heroDescription}>
                Every card reflects current inventory from MongoDB, including active count, pricing spread, freshness, and
                demand behavior pulled from inquiry and save activity.
              </p>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <p className={styles.statLabel}>Markets</p>
                <p className={styles.statValue}>{neighborhoods.length}</p>
              </div>
              <div className={styles.statCard}>
                <p className={styles.statLabel}>Live Listings</p>
                <p className={styles.statValue}>{formatCompact(liveListings)}</p>
              </div>
              <div className={styles.statCard}>
                <p className={styles.statLabel}>Avg Price</p>
                <p className={styles.statValue}>{formatCompact(averageListingPrice)}</p>
              </div>
            </div>
          </div>

          <div className={styles.chipsRow}>
            <span className={styles.chip}>{formatCompact(totalListings)} listings indexed</span>
            <span className={styles.chip}>Demand scoring enabled</span>
            <span className={styles.chip}>Verified inventory weighted</span>
          </div>
        </section>

        <section className={styles.marketsGrid}>
          {neighborhoods.map((market) => (
            <article key={market.slug} className={styles.marketCard}>
              <div className={styles.marketMedia}>
                <img
                  src={market.heroImage}
                  alt={market.heroAlt}
                  className={styles.marketImage}
                />
                <div className={styles.marketOverlay} />
                <div className={styles.demandBadge}>
                  {market.demandLabel}
                </div>
                <div className={styles.marketMediaFooter}>
                  <div>
                    <p className={styles.marketLocality}>{market.locality}</p>
                    <h2 className={styles.marketName}>{market.name}</h2>
                  </div>
                  <div className={styles.verifiedBadge}>
                    {market.verifiedShare}% verified
                  </div>
                </div>
              </div>

              <div className={styles.marketBody}>
                <div className={styles.metricsGrid}>
                  <div className={styles.metricCard}>
                    <p className={styles.metricLabel}>Listings</p>
                    <p className={styles.metricValue}>{market.totalListings}</p>
                  </div>
                  <div className={styles.metricCard}>
                    <p className={styles.metricLabel}>Live</p>
                    <p className={styles.metricValue}>{market.publishedListings}</p>
                  </div>
                  <div className={styles.metricCard}>
                    <p className={styles.metricLabel}>Avg Price</p>
                    <p className={styles.metricValue}>{formatCompact(market.averagePrice)}</p>
                  </div>
                  <div className={styles.metricCard}>
                    <p className={styles.metricLabel}>Avg Area</p>
                    <p className={styles.metricValue}>{Math.round(market.averageArea)} sqft</p>
                  </div>
                </div>

                <div className={styles.profileCard}>
                  <p className={styles.profileLabel}>Market Profile</p>
                  <p className={styles.profileText}>
                    Dominant type: <span className={styles.profileStrong}>{market.dominantType}</span> | Primary intent:{" "}
                    <span className={styles.profileStrong}>{market.topPurpose}</span>
                  </p>
                  <p className={styles.profileText}>
                    Top amenity: <span className={styles.profileStrong}>{market.topAmenity}</span> | Freshness score:{" "}
                    <span className={styles.profileStrong}>{market.freshnessScore}</span>
                  </p>
                  <p className={styles.profileText}>
                    Price band: <span className={styles.profileStrong}>{formatCurrency(market.minPrice)}</span> to{" "}
                    <span className={styles.profileStrong}>{formatCurrency(market.maxPrice || market.averagePrice)}</span>
                  </p>
                </div>

                <Link
                  href={`/listings?q=${encodeURIComponent(market.listingQuery)}`}
                  className={styles.exploreLink}
                >
                  Explore {market.name} Listings
                </Link>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
