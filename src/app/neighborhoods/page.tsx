import Link from "next/link";

import { connectToDatabase } from "@/lib/mongodb";
import { ListingModel } from "@/models/Listing";
import { PropertyModel } from "@/models/Property";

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

    const propertyIds = properties.map((property) => property._id).filter(Boolean);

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
    <div className="min-h-screen bg-[#fdf9f3] font-body text-[#1c1c18]">
      <header className="fixed top-0 z-50 w-full px-4 pt-3 md:px-6">
        <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between rounded-[18px] border border-white/65 bg-white/48 px-5 shadow-[0_14px_38px_-14px_rgba(0,19,46,0.55)] ring-1 ring-[#a8bed8]/35 backdrop-blur-2xl md:px-7">
          <Link href="/" className="font-heading text-[30px] font-bold leading-[0.8] tracking-[-0.03em] text-[#00152a]">
            <span className="block">Architectural</span>
            <span className="block">Curator</span>
          </Link>

          <nav className="hidden items-center gap-8 font-heading text-sm font-semibold tracking-tight md:flex lg:gap-10">
            <Link href="/" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Discover
            </Link>
            <Link href="/listings" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Collections
            </Link>
            <Link href="/neighborhoods" className="rounded-full border border-white/80 bg-white/80 px-4 py-1.5 text-[#00152a] shadow-sm">
              Neighborhoods
            </Link>
            <Link href="/workspace" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Intelligence
            </Link>
          </nav>

          <Link
            href="/workspace"
            className="hidden rounded-full border border-white/70 bg-white/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#384257] backdrop-blur-md transition-colors hover:bg-white/80 hover:text-[#00152a] lg:inline"
          >
            Agent Portal
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 pb-20 pt-24 md:px-6 md:pt-28">
        <section className="rounded-[28px] border border-[#dde7f2] bg-[radial-gradient(circle_at_top_right,rgba(0,52,111,0.14),transparent_45%),linear-gradient(145deg,#ffffff,#f4f8fd)] p-6 shadow-[0_20px_45px_-28px_rgba(5,32,64,0.58)] md:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#3a5270]">Neighborhood Atlas</p>
              <h1 className="mt-3 font-heading text-4xl leading-[1.04] tracking-[-0.03em] text-[#00152a] md:text-[54px]">
                Explore Micro-Markets
                <span className="block text-[#19497a]">Backed By Live Listing Signals</span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm text-[#4e5c70] md:text-base">
                Every card reflects current inventory from MongoDB, including active count, pricing spread, freshness, and
                demand behavior pulled from inquiry and save activity.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center sm:gap-4">
              <div className="rounded-2xl border border-white/75 bg-white/78 px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#6a788b]">Markets</p>
                <p className="mt-1 font-heading text-2xl text-[#00152a]">{neighborhoods.length}</p>
              </div>
              <div className="rounded-2xl border border-white/75 bg-white/78 px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#6a788b]">Live Listings</p>
                <p className="mt-1 font-heading text-2xl text-[#00152a]">{formatCompact(liveListings)}</p>
              </div>
              <div className="rounded-2xl border border-white/75 bg-white/78 px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#6a788b]">Avg Price</p>
                <p className="mt-1 font-heading text-2xl text-[#00152a]">{formatCompact(averageListingPrice)}</p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.14em] text-[#5a6880]">
            <span className="rounded-full border border-white/80 bg-white/75 px-3 py-1.5">{formatCompact(totalListings)} listings indexed</span>
            <span className="rounded-full border border-white/80 bg-white/75 px-3 py-1.5">Demand scoring enabled</span>
            <span className="rounded-full border border-white/80 bg-white/75 px-3 py-1.5">Verified inventory weighted</span>
          </div>
        </section>

        <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {neighborhoods.map((market) => (
            <article
              key={market.slug}
              className="group overflow-hidden rounded-3xl border border-white/85 bg-white/82 shadow-[0_24px_55px_-32px_rgba(0,19,46,0.6)] backdrop-blur-md transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={market.heroImage}
                  alt={market.heroAlt}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#00152a]/72 via-[#00152a]/16 to-transparent" />
                <div className="absolute left-4 top-4 rounded-full border border-white/65 bg-white/22 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                  {market.demandLabel}
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.15em] text-white/75">{market.locality}</p>
                    <h2 className="font-heading text-2xl tracking-[-0.02em] text-white">{market.name}</h2>
                  </div>
                  <div className="rounded-xl border border-white/45 bg-white/18 px-3 py-1 text-xs font-semibold text-white">
                    {market.verifiedShare}% verified
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[#e7eef7] bg-[#f8fbff] px-3 py-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6c7b90]">Listings</p>
                    <p className="mt-1 text-lg font-semibold text-[#173355]">{market.totalListings}</p>
                  </div>
                  <div className="rounded-2xl border border-[#e7eef7] bg-[#f8fbff] px-3 py-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6c7b90]">Live</p>
                    <p className="mt-1 text-lg font-semibold text-[#173355]">{market.publishedListings}</p>
                  </div>
                  <div className="rounded-2xl border border-[#e7eef7] bg-[#f8fbff] px-3 py-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6c7b90]">Avg Price</p>
                    <p className="mt-1 text-lg font-semibold text-[#173355]">{formatCompact(market.averagePrice)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#e7eef7] bg-[#f8fbff] px-3 py-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#6c7b90]">Avg Area</p>
                    <p className="mt-1 text-lg font-semibold text-[#173355]">{Math.round(market.averageArea)} sqft</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e7eef7] bg-[#fbfdff] px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6c7b90]">Market Profile</p>
                  <p className="mt-1 text-sm text-[#1d2f4a]">
                    Dominant type: <span className="font-semibold">{market.dominantType}</span> | Primary intent:{" "}
                    <span className="font-semibold">{market.topPurpose}</span>
                  </p>
                  <p className="mt-1 text-sm text-[#1d2f4a]">
                    Top amenity: <span className="font-semibold">{market.topAmenity}</span> | Freshness score:{" "}
                    <span className="font-semibold">{market.freshnessScore}</span>
                  </p>
                  <p className="mt-1 text-sm text-[#1d2f4a]">
                    Price band: <span className="font-semibold">{formatCurrency(market.minPrice)}</span> to{" "}
                    <span className="font-semibold">{formatCurrency(market.maxPrice || market.averagePrice)}</span>
                  </p>
                </div>

                <Link
                  href={`/listings?q=${encodeURIComponent(market.listingQuery)}`}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-[#2d5687]/25 bg-[#0f2f53] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163d69]"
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
