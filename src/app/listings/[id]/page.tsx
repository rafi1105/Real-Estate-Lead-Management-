import mongoose from "mongoose";
import Link from "next/link";
import { notFound } from "next/navigation";

import { connectToDatabase } from "@/lib/mongodb";
import { ListingModel } from "@/models/Listing";
import { PropertyModel } from "@/models/Property";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

type LegacyListingDetail = {
  id: string;
  title: string;
  address: string;
  reference: string;
  beds: string;
  baths: string;
  living: string;
  lot: string;
  price: string;
  marketInsight: string;
};

type AddressValue = {
  line1?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  neighborhood?: string;
  landmark?: string;
};

type MediaValue = {
  url?: string;
  kind?: string;
  alt?: string;
};

type ListingRecord = {
  _id: unknown;
  listingCode?: string;
  seoSlug?: string;
  listingStatus?: string;
  viewCount?: number;
  saveCount?: number;
  inquiryCount?: number;
  propertyId: unknown;
};

type PropertyRecord = {
  _id: unknown;
  title?: string;
  propertyType?: string;
  purpose?: string;
  price?: number;
  currency?: string;
  address?: AddressValue;
  areaSqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  legalInfo?: {
    ownershipStatus?: string;
    documentStatus?: string;
    notes?: string;
  };
  media?: MediaValue[];
  status?: string;
  verified?: boolean;
  freshnessScore?: number;
};

type DetailViewModel = {
  id: string;
  title: string;
  address: string;
  reference: string;
  beds: string;
  baths: string;
  living: string;
  lot: string;
  price: string;
  marketInsight: string;
  verified: boolean;
  purpose: string;
  propertyType: string;
  listingStatus: string;
  gallery: Array<{ url: string; alt: string }>;
  mediaCount: number;
  amenities: string[];
  legal: {
    propertyType: string;
    ownership: string;
    documentation: string;
    zoning: string;
  };
  mortgageEstimate: string;
  hoaEstimate: string;
  agentName: string;
  agentTitle: string;
  stats: {
    views: number;
    saves: number;
    inquiries: number;
  };
};

const fallbackDetails: Record<string, LegacyListingDetail> = {
  "obsidian-pavilion": {
    id: "obsidian-pavilion",
    title: "The Obsidian Pavilion",
    address: "1280 Skyline Drive, Hollywood Hills, CA",
    reference: "AC-99210",
    beds: "05",
    baths: "06",
    living: "6,420",
    lot: "1.2",
    price: "$18,450,000",
    marketInsight:
      "Properties in Hollywood Hills have seen a 12.4% increase in value over the last 18 months.",
  },
  "canyon-monolith": {
    id: "canyon-monolith",
    title: "Canyon Monolith",
    address: "44 Crestline Ridge, Silver Lake, CA",
    reference: "AC-77422",
    beds: "03",
    baths: "03",
    living: "3,100",
    lot: "0.7",
    price: "$4,200,000",
    marketInsight:
      "Architectural homes in Silver Lake are seeing stronger buyer demand versus prior quarter.",
  },
  "glass-house-estate": {
    id: "glass-house-estate",
    title: "Glass House Estate",
    address: "901 Trousdale Place, Beverly Hills, CA",
    reference: "AC-66780",
    beds: "05",
    baths: "06",
    living: "5,400",
    lot: "0.9",
    price: "$8,900,000",
    marketInsight:
      "Trousdale inventory is tightly held, with premium modern estates moving quickly.",
  },
};

const defaultGallery = [
  {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCAj4i_YVMpF-1-OgVFmS3AgWIF8bnFxoUCMwk-JAm6i0O32O8nSyccgQTGlIEpgl0YnNZ_oe073IoQzhIsn-VxE6DOBoPqjCu20gl_smdr2dx4yQ-g7wdFT8iyuvvBFJf9lIpfGfJPLh-w4KdAoko5nYfqibYrImyjkcjA8rNuvPtkav4dhDhlirr-lBtobXqES8lunmdCSJ1lzAlsTg5zpsln1GvdLpt11dcuEiVyM__K_7ACWPJi2FroeuRseJKD6710sbjFvRj1",
    alt: "Modernist architectural exterior at sunset",
  },
  {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuDJ3D6orJddL8wR5DvOUqQ3mIUfuZV_WQ8TH_Up99QQg4RR4X_sSHtH-kjbWtbrWLv3YcCvYutoZMAxWIwTlKuutDhABL2XEl8X5Cy2kJrnHfLWMSehOM2FBxJpaoEZ9gThK1crKx6ldSkUkDMizqHJgXeCfpMvAgvMuIcGPAR6WdvSblfAnQ07KQCjzWHq8DBNkYkz4dvGHRYy8Cl1kkdqrWNPbylCNAkXxmyEHYqykzUPHeubJzLCoZUy7SwLhgB_sFS80Lfko258",
    alt: "Minimalist interior living space",
  },
  {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAG3dcb2OQycsFpNdz4NxX3NZTSwuKkEPEF2NhKDcE6pyxFEZQtAtMY8zvVClNmTiFnNpaHFUol2_H6UZanaT2tupHz8xbnt2iGdHNqS5geSbsxkuAcNFdy8sjHqxH5LfG-iNl8MuasQDOsfe1TbG8jYqqWGY5PklNbGP_E5RdoB1v5vVAErlvd3VLU_mSa91K8uBTcBNGmcQB-8Rtcc7V-Ahzo_ELTRA0B_x2D4Cvh5_7AzffZzbjx3TIp1JhGdhqZQxAFdRu1t7n-",
    alt: "High-end kitchen finishes",
  },
];

function toTitleCase(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((word) => `${word[0]?.toUpperCase() || ""}${word.slice(1).toLowerCase()}`)
    .join(" ");
}

function formatCurrency(value: number | undefined, currency = "USD"): string {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "$0";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCompactCurrency(value: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatAddress(address: AddressValue | undefined): string {
  if (!address) {
    return "Address available on request";
  }

  const line = [address.line1, address.neighborhood, address.city, address.state, address.country]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);

  return line.length > 0 ? line.join(", ") : "Address available on request";
}

function estimateMortgageMonthly(price: number): number {
  const monthlyRate = 0.065 / 12;
  const totalMonths = 30 * 12;

  return (price * monthlyRate) / (1 - (1 + monthlyRate) ** -totalMonths);
}

function estimateHoa(areaSqft?: number): number {
  if (typeof areaSqft !== "number" || Number.isNaN(areaSqft) || areaSqft <= 0) {
    return 1250;
  }

  return Math.max(550, Math.round(areaSqft * 0.35));
}

function amenityIcon(amenity: string): string {
  const value = amenity.toLowerCase();

  if (value.includes("pool")) {
    return "pool";
  }
  if (value.includes("garage") || value.includes("parking")) {
    return "directions_car";
  }
  if (value.includes("security") || value.includes("camera")) {
    return "videocam";
  }
  if (value.includes("spa")) {
    return "spa";
  }
  if (value.includes("wine")) {
    return "wine_bar";
  }
  if (value.includes("fire")) {
    return "local_fire_department";
  }

  return "star";
}

function toListingLookup(identifier: string): Record<string, unknown> {
  const trimmed = identifier.trim();

  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return {
      $or: [
        { _id: trimmed },
        { seoSlug: trimmed.toLowerCase() },
        { listingCode: trimmed.toUpperCase() },
      ],
    };
  }

  return {
    $or: [{ seoSlug: trimmed.toLowerCase() }, { listingCode: trimmed.toUpperCase() }],
  };
}

function buildGallery(media: MediaValue[] | undefined): Array<{ url: string; alt: string }> {
  const mediaImages = Array.isArray(media)
    ? media
        .filter((item) => typeof item?.url === "string" && item.url.trim().length > 0)
        .map((item) => ({
          url: String(item.url).trim(),
          alt:
            typeof item.alt === "string" && item.alt.trim()
              ? item.alt.trim()
              : "Property media",
        }))
    : [];

  if (mediaImages.length >= 3) {
    return mediaImages.slice(0, 3);
  }

  return [...mediaImages, ...defaultGallery].slice(0, 3);
}

function buildMarketInsight(property: PropertyRecord): string {
  const freshness =
    typeof property.freshnessScore === "number" && Number.isFinite(property.freshnessScore)
      ? `${property.freshnessScore}/100`
      : "N/A";

  const purpose = toTitleCase(property.purpose || "buy");
  const type = toTitleCase(property.propertyType || "property");

  return `${type} demand for ${purpose.toLowerCase()} activity is stable. Freshness score currently sits at ${freshness} based on listing recency and market response.`;
}

function buildFallbackViewModel(id: string): DetailViewModel | null {
  const detail = fallbackDetails[id];
  if (!detail) {
    return null;
  }

  return {
    id: detail.id,
    title: detail.title,
    address: detail.address,
    reference: detail.reference,
    beds: detail.beds,
    baths: detail.baths,
    living: `${detail.living} SQFT`,
    lot: `${detail.lot} ACRE`,
    price: detail.price,
    marketInsight: detail.marketInsight,
    verified: true,
    purpose: "Buy",
    propertyType: "Single Family Residence",
    listingStatus: "Published",
    gallery: defaultGallery,
    mediaCount: 24,
    amenities: [
      "Infinity Edge Pool",
      "Dual Outdoor Firepits",
      "Gallery Garage",
      "Bespoke Wine Vault",
      "Private Wellness Spa",
      "State-of-the-art Security",
    ],
    legal: {
      propertyType: "Single Family Residence",
      ownership: "Fee Simple",
      documentation: "Verified Listing Package",
      zoning: "LA-RE15 (Estate)",
    },
    mortgageEstimate: "$92.4K/mo",
    hoaEstimate: "$1,250/mo",
    agentName: "Julian Voss",
    agentTitle: "Elite Curator | Global Estates",
    stats: {
      views: 1842,
      saves: 137,
      inquiries: 29,
    },
  };
}

function buildBackendViewModel(listing: ListingRecord, property: PropertyRecord, id: string): DetailViewModel {
  const gallery = buildGallery(property.media);
  const rawPrice = typeof property.price === "number" ? property.price : 0;
  const currency = property.currency || "USD";
  const lotAcre =
    typeof property.areaSqft === "number" && property.areaSqft > 0
      ? `${(property.areaSqft / 43560).toFixed(2)} ACRE`
      : "Not disclosed";

  const amenities =
    Array.isArray(property.amenities) && property.amenities.length > 0
      ? property.amenities.slice(0, 6).map((item) => toTitleCase(item))
      : [
          "Infinity Edge Pool",
          "Private Garage",
          "Dedicated Security",
          "Curated Living Spaces",
          "Private Terrace",
          "Designer Kitchen",
        ];

  const listingCode =
    typeof listing.listingCode === "string" && listing.listingCode.trim()
      ? listing.listingCode
      : `AC-${String(property._id).slice(-5).toUpperCase()}`;

  return {
    id:
      typeof listing.seoSlug === "string" && listing.seoSlug.trim()
        ? listing.seoSlug
        : String(listing._id || id),
    title: property.title || "Untitled Listing",
    address: formatAddress(property.address),
    reference: listingCode,
    beds:
      typeof property.bedrooms === "number" && Number.isFinite(property.bedrooms)
        ? String(property.bedrooms).padStart(2, "0")
        : "--",
    baths:
      typeof property.bathrooms === "number" && Number.isFinite(property.bathrooms)
        ? String(property.bathrooms).padStart(2, "0")
        : "--",
    living:
      typeof property.areaSqft === "number" && Number.isFinite(property.areaSqft)
        ? `${property.areaSqft.toLocaleString("en-US")} SQFT`
        : "Not disclosed",
    lot: lotAcre,
    price: formatCurrency(rawPrice, currency),
    marketInsight: buildMarketInsight(property),
    verified: property.verified === true,
    purpose: toTitleCase(property.purpose || "buy"),
    propertyType: toTitleCase(property.propertyType || "property"),
    listingStatus: toTitleCase(listing.listingStatus || "published"),
    gallery,
    mediaCount: Array.isArray(property.media) ? property.media.length : gallery.length,
    amenities,
    legal: {
      propertyType: toTitleCase(property.propertyType || "property"),
      ownership: property.legalInfo?.ownershipStatus || "Ownership details available on request",
      documentation:
        property.legalInfo?.documentStatus ||
        (property.verified ? "Verified listing documents" : "Pending verification"),
      zoning: property.legalInfo?.notes || `${toTitleCase(property.status || "active")} listing zoning not disclosed`,
    },
    mortgageEstimate: `${formatCompactCurrency(estimateMortgageMonthly(rawPrice), currency)}/mo`,
    hoaEstimate: `${formatCurrency(estimateHoa(property.areaSqft), currency)}/mo`,
    agentName: "Architectural Curator Team",
    agentTitle: `${toTitleCase(property.purpose || "buy")} Specialist Desk`,
    stats: {
      views: typeof listing.viewCount === "number" ? listing.viewCount : 0,
      saves: typeof listing.saveCount === "number" ? listing.saveCount : 0,
      inquiries: typeof listing.inquiryCount === "number" ? listing.inquiryCount : 0,
    },
  };
}

async function loadPropertyDetail(id: string): Promise<DetailViewModel | null> {
  try {
    await connectToDatabase();

    const listing = (await ListingModel.findOne(toListingLookup(id)).lean()) as ListingRecord | null;
    if (listing) {
      const property = (await PropertyModel.findById(listing.propertyId).lean()) as PropertyRecord | null;
      if (property) {
        return buildBackendViewModel(listing, property, id);
      }
    }

    if (mongoose.Types.ObjectId.isValid(id)) {
      const propertyById = (await PropertyModel.findById(id).lean()) as PropertyRecord | null;
      if (propertyById) {
        const listingByProperty = (await ListingModel.findOne({ propertyId: propertyById._id }).lean()) as
          | ListingRecord
          | null;

        const syntheticListing: ListingRecord =
          listingByProperty ||
          {
            _id: propertyById._id,
            propertyId: propertyById._id,
            listingCode: `AC-${String(propertyById._id).slice(-6).toUpperCase()}`,
            seoSlug: undefined,
            listingStatus: propertyById.status === "active" ? "published" : "draft",
            viewCount: 0,
            saveCount: 0,
            inquiryCount: 0,
          };

        return buildBackendViewModel(syntheticListing, propertyById, id);
      }
    }

    return buildFallbackViewModel(id);
  } catch {
    return buildFallbackViewModel(id);
  }
}

export default async function ListingDetailPage({ params }: PageProps) {
  const { id } = await params;
  const detail = await loadPropertyDetail(id);

  if (!detail) {
    notFound();
  }

  const [mainImage, sideTopImage, sideBottomImage] = detail.gallery;

  return (
    <div className="bg-[#fdf9f3] font-body text-[#1c1c18]">
      <nav className="fixed top-0 z-50 w-full bg-[#fdf9f3]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-20 w-full max-w-screen-2xl items-center justify-between px-4 md:px-8">
          <Link href="/" className="font-heading text-2xl font-bold tracking-tight text-[#00152a]">
            Architectural Curator
          </Link>

          <div className="hidden items-center gap-8 md:flex lg:gap-10">
            <Link
              href="/"
              className="border-b-2 border-[#00152a] pb-1 font-heading font-semibold tracking-tight text-[#00152a]"
            >
              Discover
            </Link>
            <Link
              href="/listings"
              className="font-heading font-medium tracking-tight text-slate-500 transition-colors hover:text-[#00152a]"
            >
              Collections
            </Link>
            <Link
              href="/neighborhoods"
              className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]"
            >
              Neighborhoods
            </Link>
            <Link
              href="/workspace"
              className="font-heading font-medium tracking-tight text-slate-500 transition-colors hover:text-[#00152a]"
            >
              Intelligence
            </Link>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <Link
              href="/workspace"
              className="hidden px-4 py-2 text-sm font-medium text-slate-500 transition-all hover:text-[#00152a] lg:block"
            >
              Agent Portal
            </Link>
            <Link
              href="/auth/register"
              className="rounded-lg bg-[#00152a] px-5 py-3 text-xs font-semibold tracking-tight text-white transition-transform duration-200 hover:scale-95 md:px-6 md:text-sm"
            >
              List Property
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-screen-2xl px-4 pb-20 pt-24 md:px-8">
        <section className="mb-12 grid grid-cols-1 gap-3 md:grid-cols-[2fr_1fr] md:grid-rows-[300px_300px]">
          <div className="group relative overflow-hidden rounded-lg md:row-span-2">
            <img
              alt={mainImage.alt}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              src={mainImage.url}
            />
            <div className="absolute bottom-6 left-6">
              <button className="flex items-center gap-2 rounded-full bg-[#fdf9f3]/90 px-5 py-3 text-sm font-semibold text-[#00152a] backdrop-blur-md transition-colors hover:bg-[#fdf9f3]">
                <span className="material-symbols-outlined text-sm">videocam</span>
                Virtual Tour
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg">
            <img alt={sideTopImage.alt} className="h-full w-full object-cover" src={sideTopImage.url} />
          </div>

          <div className="relative overflow-hidden rounded-lg">
            <img alt={sideBottomImage.alt} className="h-full w-full object-cover" src={sideBottomImage.url} />
            <button className="absolute inset-0 bg-[#00152a]/40 text-lg font-bold text-white backdrop-blur-[2px] transition-colors hover:bg-[#00152a]/50">
              View {Math.max(3, detail.mediaCount)} Photos
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-16 lg:grid-cols-12">
          <div className="space-y-20 lg:col-span-8">
            <header>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span
                  className={`rounded px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${
                    detail.verified ? "bg-[#9ff5c1] text-[#167249]" : "bg-[#ffdbcd] text-[#7d2d00]"
                  }`}
                >
                  {detail.verified ? "Verified Listing" : "Live Listing"}
                </span>
                <span className="rounded bg-[#f1ede7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#334d69]">
                  {detail.purpose}
                </span>
                <span className="rounded bg-[#e9eef6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1d3a5a]">
                  {detail.listingStatus}
                </span>
                <span className="font-numeric text-sm text-slate-400">REF: {detail.reference}</span>
              </div>

              <h1 className="mb-4 font-heading text-4xl font-extrabold leading-none tracking-tight text-[#00152a] md:text-6xl">
                {detail.title}
              </h1>

              <p className="flex items-center gap-2 text-lg font-light text-slate-500 md:text-xl">
                <span className="material-symbols-outlined text-[#00152a]">location_on</span>
                {detail.address}
              </p>

              <div className="mt-10 flex flex-wrap gap-x-12 gap-y-6 border-b border-[#c3c6ce]/30 pb-10">
                {[
                  ["Bedrooms", detail.beds],
                  ["Bathrooms", detail.baths],
                  ["Living Area", detail.living],
                  ["Lot Size", detail.lot],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      {label}
                    </p>
                    <p className="font-numeric text-2xl font-medium">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f7f3ed] px-3 py-1 text-xs font-semibold text-[#2d425d]">
                  <span className="material-symbols-outlined text-sm">visibility</span>
                  {detail.stats.views.toLocaleString("en-US")} views
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f7f3ed] px-3 py-1 text-xs font-semibold text-[#2d425d]">
                  <span className="material-symbols-outlined text-sm">favorite</span>
                  {detail.stats.saves.toLocaleString("en-US")} saves
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f7f3ed] px-3 py-1 text-xs font-semibold text-[#2d425d]">
                  <span className="material-symbols-outlined text-sm">mail</span>
                  {detail.stats.inquiries.toLocaleString("en-US")} inquiries
                </span>
              </div>
            </header>

            <section>
              <h2 className="mb-6 font-heading text-2xl font-bold">Overview</h2>
              <div className="space-y-6 text-lg leading-relaxed text-[#43474d]">
                <p>
                  {detail.title} is a curated {detail.propertyType.toLowerCase()} offering in a high-demand pocket,
                  designed for buyers who prioritize architecture, location quality, and long-term value.
                </p>
                <p>
                  The home is currently listed for {detail.purpose.toLowerCase()} with a live brokerage workflow and
                  verified media package. Use the action panel to book a private showing or request negotiation details.
                </p>
              </div>
            </section>

            <section>
              <h2 className="mb-8 font-heading text-2xl font-bold">Curated Amenities</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {detail.amenities.map((label) => (
                  <article
                    key={label}
                    className="flex flex-col gap-4 rounded-xl bg-[#f7f3ed] p-8 transition-colors hover:bg-[#ebe8e2]"
                  >
                    <span className="material-symbols-outlined text-3xl text-[#00152a]">
                      {amenityIcon(label)}
                    </span>
                    <span className="text-sm font-bold tracking-tight">{label}</span>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-[#f7f3ed] p-10">
              <h2 className="mb-10 font-heading text-2xl font-bold">Neighborhood Intelligence</h2>
              <div className="grid gap-12 md:grid-cols-2">
                <div className="space-y-8">
                  {[
                    ["92", "Walk Score", "Walker's paradise. Daily errands do not require a car."],
                    ["84", "Transit Score", "Excellent transit for most regular trips."],
                  ].map(([score, title, text]) => (
                    <article key={title} className="flex items-start gap-4">
                      <div className="rounded-lg border border-[#c3c6ce]/20 bg-[#fdf9f3] p-3 font-numeric text-xl font-bold text-[#00152a]">
                        {score}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold">{title}</h4>
                        <p className="text-sm text-[#43474d]">{text}</p>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="space-y-6">
                  <h4 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Nearby Top-Rated Schools
                  </h4>
                  <div className="space-y-4">
                    {[
                      ["Westside Academy", "10/10"],
                      ["Hillside Elementary", "9/10"],
                      ["Sunset Preparatory", "9/10"],
                    ].map(([school, rating]) => (
                      <div
                        key={school}
                        className="flex items-center justify-between border-b border-[#c3c6ce]/20 pb-2"
                      >
                        <span className="text-sm">{school}</span>
                        <span className="font-numeric font-bold text-[#0a6c44]">{rating}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-6 font-heading text-2xl font-bold">Legal & Ownership</h2>
              <div className="grid gap-8 md:grid-cols-2">
                {[
                  ["Property Type", detail.legal.propertyType],
                  ["Ownership", detail.legal.ownership],
                  ["Documentation", detail.legal.documentation],
                  ["Zoning / Notes", detail.legal.zoning],
                ].map(([label, value]) => (
                  <div key={label} className="border-l-2 border-[#c3c6ce]/30 py-2 pl-6">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {label}
                    </p>
                    <p className="font-semibold">{value}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="rounded-2xl border border-[#c3c6ce]/20 bg-white p-8 shadow-[0_32px_64px_-12px_rgba(28,28,24,0.06)]">
              <div className="mb-8">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Listing Price
                </p>
                <p className="font-numeric text-4xl font-extrabold text-[#00152a]">{detail.price}</p>
              </div>

              <div className="space-y-4">
                <Link
                  href={`/workspace?tab=tasks&listing=${encodeURIComponent(detail.id)}`}
                  className="block w-full rounded-lg bg-[#ffdbcd] py-4 text-center font-heading font-bold text-[#360f00] transition-all hover:brightness-95"
                >
                  Schedule a Private Tour
                </Link>
                <Link
                  href={`/workspace?tab=support&listing=${encodeURIComponent(detail.id)}`}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#00152a] py-4 text-center font-heading font-bold text-white transition-all hover:bg-[#102a43]"
                >
                  <span className="material-symbols-outlined text-sm">mail</span>
                  Inquire for Details
                </Link>
              </div>

              <div className="mt-8 border-t border-[#c3c6ce]/20 pt-8">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 overflow-hidden rounded-full bg-[#f1ede7]">
                    <img
                      alt={detail.agentName}
                      className="h-full w-full object-cover"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuAUpOLf2GTBvsg1H7ul2PYC2RmB9TiBJ_tsZ7MCqGQUYLdSvckbQwFyIskM6jIqCUHrNJN5l-EimPfd0s1nPwZqlKbDaVebrTjpXuNUR0XAcLIzFxsSBIa33k2fu8LIIq_mHPLlvSlSxp3_XrOcinidpoX1scn3wN6iscJui-DFri4vPS4uInCcY0eMKBNRWQMgWp-zYJxvGGCfT3flMNOKDEo_3IY2wijm941eBsDtn5Os-eOerHjA0LU9lECfT8Dj955F_g_goMwL"
                    />
                  </div>
                  <div>
                    <p className="font-bold text-[#00152a]">{detail.agentName}</p>
                    <p className="text-xs text-slate-400">{detail.agentTitle}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4 text-center">
                <article className="rounded-lg bg-[#f7f3ed] py-3">
                  <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Mortgage
                  </p>
                  <p className="text-xs font-bold text-[#00152a]">{detail.mortgageEstimate}</p>
                </article>
                <article className="rounded-lg bg-[#f7f3ed] py-3">
                  <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    HOA Fees
                  </p>
                  <p className="text-xs font-bold text-[#00152a]">{detail.hoaEstimate}</p>
                </article>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-[#0a6c44]/10 bg-[#9ff5c1]/20 p-6">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#167249]">
                <span className="material-symbols-outlined text-sm">trending_up</span>
                Market Insight
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#167249]">{detail.marketInsight}</p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="w-full bg-[#f7f3ed] px-8 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 md:flex-row">
          <p className="font-heading text-lg font-bold text-[#00152a]">Architectural Curator</p>
          <div className="flex flex-wrap justify-center gap-8">
            <Link
              href="/"
              className="text-sm uppercase tracking-[0.14em] text-slate-500 transition-opacity hover:text-[#00152a] hover:underline"
            >
              Terms of Service
            </Link>
            <Link
              href="/"
              className="text-sm uppercase tracking-[0.14em] text-slate-500 transition-opacity hover:text-[#00152a] hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/auth/register"
              className="text-sm uppercase tracking-[0.14em] text-slate-500 transition-opacity hover:text-[#00152a] hover:underline"
            >
              Contact
            </Link>
            <Link
              href="/"
              className="text-sm uppercase tracking-[0.14em] text-slate-500 transition-opacity hover:text-[#00152a] hover:underline"
            >
              Cookie Settings
            </Link>
          </div>
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Copyright 2024 Architectural Curator. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
