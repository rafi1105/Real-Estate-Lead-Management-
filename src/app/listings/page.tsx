"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { apiRequest } from "@/lib/client/api";

type BackendPropertyType =
  | "apartment"
  | "villa"
  | "house"
  | "office"
  | "land"
  | "shop"
  | "warehouse"
  | "other";

type FilterPropertyType = "all" | BackendPropertyType;
type SortMode = "newest" | "price-high" | "price-low";
type ViewMode = "cards" | "compact";

type SearchApiMedia = {
  url: string;
  kind?: string;
  alt?: string;
};

type SearchApiItem = {
  id: string;
  title: string;
  price: number;
  currency: string;
  purpose: string;
  propertyType: BackendPropertyType;
  bedrooms?: number;
  bathrooms?: number;
  areaSqft?: number;
  amenities?: string[];
  media?: SearchApiMedia[];
  city?: string;
  neighborhood?: string;
  country?: string;
  verified?: boolean;
  freshnessScore?: number;
  createdAt?: string;
};

type SearchApiResponse = {
  data: SearchApiItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type Listing = {
  id: string;
  title: string;
  price: string;
  priceValue: number;
  location: string;
  beds: number;
  baths: number;
  area: string;
  daysAgo: number;
  image: string;
  propertyType: string;
  backendPropertyType: BackendPropertyType;
  amenities: string[];
  mapTop: string;
  mapLeft: string;
  verified: boolean;
};

const fallbackListings: Listing[] = [
  {
    id: "obsidian-pavilion",
    title: "The Obsidian Pavilion",
    price: "$12,450,000",
    priceValue: 12450000,
    location: "Beverly Crest, Los Angeles",
    beds: 4,
    baths: 5,
    area: "6,200 sqft",
    daysAgo: 2,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAmeliu8thBEl0HxVrXVIh03osbm3od_VBCEWYEVswc-q7yAWeHnu4c9lr07POS39dRp1BcX5wIJ6GsLDjNtdt4IroGIVYLWpYdtCC245kbiTrqoGlyEnKKFpAFhr8ZtU_EYc6sYRCxHmV_Ey3vrCz2Rfa5PcnwzxmLDqfCN7DyemqcmAnQUizKMCpThEURSLZWiT2bacvjPsiKUplnLQ0zY_yYKDQji2UvTDMSKkUmzV_zhSkICkvfwtIJ6L7io9_RrGyMotnyaehn",
    propertyType: "Villa",
    backendPropertyType: "villa",
    amenities: ["Infinity Pool", "Wine Cellar"],
    mapTop: "24%",
    mapLeft: "40%",
    verified: true,
  },
  {
    id: "canyon-monolith",
    title: "Canyon Monolith",
    price: "$4,200,000",
    priceValue: 4200000,
    location: "Silver Lake, Los Angeles",
    beds: 3,
    baths: 2,
    area: "3,100 sqft",
    daysAgo: 5,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCrsYJDn-0ezcEuO0mi-1E8fuPpaa-4KVF1piB6ZyhbpI-ubIXs2qokwWTpD74SHG9dDU-hSm15Pa4KwCe_nMxNZViphHTzyMI3ZcqMvF-VFsb9GE8DuFPUPqiAIwZ97Csl077RlwfHoxSDb7_CNFBvoxjS0NQvJWuJQIjj_fOGvXkLHsdU9OKsvOgULJQ3XmAsTHudGHJ8WUGGivnuZ1vRivV5CSE4-lWy1MSswT-k4PDuZXSnPGIRK5Q8TkoWmd61OryDH9L9Yc6c",
    propertyType: "House",
    backendPropertyType: "house",
    amenities: ["Private Gallery"],
    mapTop: "38%",
    mapLeft: "61%",
    verified: true,
  },
  {
    id: "glass-house-estate",
    title: "Glass House Estate",
    price: "$8,900,000",
    priceValue: 8900000,
    location: "Trousdale Estates, Beverly Hills",
    beds: 5,
    baths: 6,
    area: "5,400 sqft",
    daysAgo: 8,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBg-Zyf5R0kVLrs2g05zb3PpA2Bbf36Z5ZrbikVrfCfDAp-NAVg2x92fk-nK6_-FQVKsv5mSREQxGh7rqzilI4oXV65oa_lz04pnH17BaCBdcF4FiO0QQ4l4K4P-PoGjcF9DXDB3Xq08LdmX6OuL6ckH1uH5tlpqMTzOVZjppqBxDBfn57ajBge5iKBm5kWPEhpPi0WHU0J7wd1DiIipRsmwJXaAJ_y_0kOuxA46GQ4IhfiarLb-VSFCfPpGoe-6Hli6mfR1rfBN61T",
    propertyType: "Villa",
    backendPropertyType: "villa",
    amenities: ["Infinity Pool", "Wine Cellar"],
    mapTop: "53%",
    mapLeft: "30%",
    verified: true,
  },
  {
    id: "marina-reserve",
    title: "Marina Reserve Penthouse",
    price: "$18,450,000",
    priceValue: 18450000,
    location: "Santa Monica, Los Angeles",
    beds: 6,
    baths: 8,
    area: "12,400 sqft",
    daysAgo: 1,
    image: "https://images.pexels.com/photos/8730913/pexels-photo-8730913.jpeg?auto=compress&cs=tinysrgb&w=1200",
    propertyType: "Apartment",
    backendPropertyType: "apartment",
    amenities: ["Infinity Pool", "Wine Cellar", "Private Gallery"],
    mapTop: "27%",
    mapLeft: "68%",
    verified: true,
  },
  {
    id: "sunset-atrium",
    title: "Sunset Atrium House",
    price: "$9,200,000",
    priceValue: 9200000,
    location: "Hollywood Hills, Los Angeles",
    beds: 4,
    baths: 4,
    area: "4,800 sqft",
    daysAgo: 3,
    image: "https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?auto=compress&cs=tinysrgb&w=1200",
    propertyType: "House",
    backendPropertyType: "house",
    amenities: ["Private Gallery"],
    mapTop: "44%",
    mapLeft: "46%",
    verified: true,
  },
  {
    id: "bel-air-citadel",
    title: "Bel Air Citadel",
    price: "$32,000,000",
    priceValue: 32000000,
    location: "Bel Air, Los Angeles",
    beds: 7,
    baths: 9,
    area: "15,000 sqft",
    daysAgo: 12,
    image: "https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg?auto=compress&cs=tinysrgb&w=1200",
    propertyType: "Villa",
    backendPropertyType: "villa",
    amenities: ["Infinity Pool", "Wine Cellar"],
    mapTop: "62%",
    mapLeft: "54%",
    verified: true,
  },
];

const fallbackImages = fallbackListings.map((listing) => listing.image);

const mapSlots = [
  { top: "24%", left: "40%" },
  { top: "38%", left: "61%" },
  { top: "53%", left: "30%" },
  { top: "27%", left: "68%" },
  { top: "44%", left: "46%" },
  { top: "62%", left: "54%" },
];

const propertyTypeFilters: Array<{ value: FilterPropertyType; label: string }> = [
  { value: "all", label: "All" },
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Villa" },
  { value: "house", label: "House" },
  { value: "office", label: "Office" },
  { value: "land", label: "Land" },
  { value: "shop", label: "Shop" },
  { value: "warehouse", label: "Warehouse" },
  { value: "other", label: "Other" },
];

const bedroomOptions = [0, 1, 2, 3, 4];
const amenityFilters = ["Infinity Pool", "Wine Cellar", "Private Gallery"];

const propertyTypeLabels: Record<BackendPropertyType, string> = {
  apartment: "Apartment",
  villa: "Villa",
  house: "House",
  office: "Office",
  land: "Land",
  shop: "Shop",
  warehouse: "Warehouse",
  other: "Other",
};

function formatDaysAgo(days: number): string {
  if (days <= 1) {
    return "Listed 1 day ago";
  }
  return `Listed ${days} days ago`;
}

function formatPrice(value: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${value.toLocaleString("en-US")}`;
  }
}

function formatPinPrice(value: number): string {
  if (value >= 1000000) {
    const million = value / 1000000;
    const rounded = million >= 10 ? million.toFixed(0) : million.toFixed(1);
    return `$${rounded}M`;
  }

  if (value >= 1000) {
    return `$${Math.round(value / 1000)}k`;
  }

  return `$${Math.round(value)}`;
}

function parseCreatedAtToDaysAgo(createdAt?: string): number {
  if (!createdAt) {
    return 1;
  }

  const createdAtDate = new Date(createdAt);
  if (Number.isNaN(createdAtDate.getTime())) {
    return 1;
  }

  const diffMs = Date.now() - createdAtDate.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  return Math.max(1, diffDays);
}

function mapBackendListing(item: SearchApiItem, index: number): Listing {
  const slot = mapSlots[index % mapSlots.length];
  const mediaUrl =
    Array.isArray(item.media) && item.media.length > 0 && typeof item.media[0].url === "string"
      ? item.media[0].url
      : fallbackImages[index % fallbackImages.length];

  const locationParts = [item.neighborhood, item.city, item.country].filter(
    (part): part is string => typeof part === "string" && part.trim().length > 0,
  );

  return {
    id: item.id,
    title: item.title || "Untitled Property",
    price: formatPrice(item.price, item.currency || "USD"),
    priceValue: Number.isFinite(item.price) ? item.price : 0,
    location: locationParts.join(", ") || "Location unavailable",
    beds: typeof item.bedrooms === "number" ? item.bedrooms : 0,
    baths: typeof item.bathrooms === "number" ? item.bathrooms : 0,
    area:
      typeof item.areaSqft === "number" && item.areaSqft > 0
        ? `${item.areaSqft.toLocaleString("en-US")} sqft`
        : "N/A",
    daysAgo: parseCreatedAtToDaysAgo(item.createdAt),
    image: mediaUrl,
    propertyType: propertyTypeLabels[item.propertyType] || "Other",
    backendPropertyType: item.propertyType,
    amenities: Array.isArray(item.amenities) ? item.amenities : [],
    mapTop: slot.top,
    mapLeft: slot.left,
    verified: Boolean(item.verified),
  };
}

type BaseIconProps = {
  className?: string;
};

type HeartIconProps = {
  className?: string;
  filled?: boolean;
};

function IconTune({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="6" r="1.8" fill="currentColor" />
      <circle cx="15" cy="12" r="1.8" fill="currentColor" />
      <circle cx="11" cy="18" r="1.8" fill="currentColor" />
    </svg>
  );
}

function IconHeart({ className = "h-5 w-5", filled = false }: HeartIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.1a4.4 4.4 0 0 1 7.5-2.8 4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

function IconLocation({ className = "h-4.5 w-4.5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconBed({ className = "h-4.5 w-4.5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 11h16v6H4z" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4 17v2M20 17v2M6.5 11V8.8a1.8 1.8 0 0 1 1.8-1.8h3.3a1.8 1.8 0 0 1 1.8 1.8V11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconBath({ className = "h-4.5 w-4.5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 12h16v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-3Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 12V7.6a1.6 1.6 0 0 1 3.2 0V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconArea({ className = "h-4.5 w-4.5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M5 5h14v14H5z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 9h6v6H9z" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2 2" />
    </svg>
  );
}

function IconFilter({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6h16l-6 7v5l-4-2v-3L4 6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function IconMap({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6.5 9.5 4l5 2 5.5-2v13.5L14.5 20l-5-2L4 20V6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9.5 4v14M14.5 6v14" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconChat({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M4.5 6.8A2.8 2.8 0 0 1 7.3 4h9.4a2.8 2.8 0 0 1 2.8 2.8v6.7a2.8 2.8 0 0 1-2.8 2.8H11l-4.8 3.7V16.3H7.3a2.8 2.8 0 0 1-2.8-2.8V6.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPlus({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconMinus({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconTarget({ className = "h-5 w-5" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconClose({ className = "h-4 w-4" }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function ListingsPage() {
  const urlSearchParams = useSearchParams();
  const [locationQuery, setLocationQuery] = useState(() => urlSearchParams.get("q")?.trim() ?? "");
  const [priceCap, setPriceCap] = useState(50000);
  const [activePropertyType, setActivePropertyType] = useState<FilterPropertyType>("all");
  const [minBedrooms, setMinBedrooms] = useState(0);
  const [activeAmenities, setActiveAmenities] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [activeMapListingId, setActiveMapListingId] = useState("");
  const [showMapCard, setShowMapCard] = useState(true);
  const [notice, setNotice] = useState("");

  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setBackendError(null);

      const searchParams = new URLSearchParams();
      searchParams.set("page", "1");
      searchParams.set("limit", "60");
      searchParams.set("maxPrice", String(priceCap * 1000));

      const trimmedQuery = locationQuery.trim();
      if (trimmedQuery) {
        searchParams.set("q", trimmedQuery);
      }

      if (activePropertyType !== "all") {
        searchParams.set("propertyType", activePropertyType);
      }

      if (minBedrooms > 0) {
        searchParams.set("bedrooms", String(minBedrooms));
      }

      try {
        const response = await apiRequest<SearchApiResponse>(
          `/api/listings/search?${searchParams.toString()}`,
          { signal: controller.signal },
        );

        const mapped = response.data.map((item, index) => mapBackendListing(item, index));
        setAllListings(mapped);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Failed to load listings from backend", error);
        setBackendError("MongoDB is not available. Showing local fallback listings.");
        setAllListings(fallbackListings);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 280);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [activePropertyType, locationQuery, minBedrooms, priceCap]);

  const filteredListings = useMemo(() => {
    const normalizedQuery = locationQuery.trim().toLowerCase();

    const locallyFiltered = allListings.filter((listing) => {
      const queryMatch =
        normalizedQuery.length === 0 ||
        listing.location.toLowerCase().includes(normalizedQuery) ||
        listing.title.toLowerCase().includes(normalizedQuery);
      const typeMatch = activePropertyType === "all" || listing.backendPropertyType === activePropertyType;
      const priceMatch = listing.priceValue <= priceCap * 1000;
      const bedroomMatch = minBedrooms === 0 || listing.beds >= minBedrooms;
      const amenitiesMatch = activeAmenities.every((amenity) => listing.amenities.includes(amenity));
      const savedMatch = !savedOnly || favorites.includes(listing.id);

      return queryMatch && typeMatch && priceMatch && bedroomMatch && amenitiesMatch && savedMatch;
    });

    const sorted = [...locallyFiltered];

    if (sortMode === "newest") {
      sorted.sort((a, b) => a.daysAgo - b.daysAgo);
    }
    if (sortMode === "price-high") {
      sorted.sort((a, b) => b.priceValue - a.priceValue);
    }
    if (sortMode === "price-low") {
      sorted.sort((a, b) => a.priceValue - b.priceValue);
    }

    return sorted;
  }, [activeAmenities, activePropertyType, allListings, favorites, locationQuery, minBedrooms, priceCap, savedOnly, sortMode]);

  const mapListings = useMemo(() => filteredListings.slice(0, 3), [filteredListings]);

  const activeMapListing =
    mapListings.find((listing) => listing.id === activeMapListingId) || mapListings[0] || null;

  useEffect(() => {
    if (mapListings.length === 0) {
      setShowMapCard(false);
      setActiveMapListingId("");
      return;
    }

    const isActiveStillVisible = mapListings.some((listing) => listing.id === activeMapListingId);
    if (!isActiveStillVisible) {
      setActiveMapListingId(mapListings[0].id);
      setShowMapCard(true);
    }
  }, [activeMapListingId, mapListings]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleAmenity = (amenity: string) => {
    setActiveAmenities((current) => {
      if (current.includes(amenity)) {
        return current.filter((item) => item !== amenity);
      }
      return [...current, amenity];
    });
  };

  const toggleFavorite = (listingId: string) => {
    setFavorites((current) => {
      if (current.includes(listingId)) {
        return current.filter((id) => id !== listingId);
      }
      return [...current, listingId];
    });
  };

  const clearAllFilters = () => {
    setLocationQuery("");
    setPriceCap(50000);
    setActivePropertyType("all");
    setMinBedrooms(0);
    setActiveAmenities([]);
    setSavedOnly(false);
    setSortMode("newest");
    setViewMode("cards");
    setNotice("Filters reset");
  };

  const toggleSavedFilter = () => {
    setSavedOnly((current) => {
      const next = !current;
      setNotice(next ? "Showing saved properties" : "Showing all properties");
      return next;
    });
  };

  const marketLabel = locationQuery.trim() || "All Markets";
  const maxPriceLabel = priceCap >= 1000 ? `$${(priceCap / 1000).toFixed(0)}M` : `$${priceCap}k`;

  return (
    <div className="bg-[#fdf9f3] text-[#1c1c18] font-body">
      {notice && (
        <div className="fixed right-5 top-22 z-60 rounded-lg border border-[#8ab1d9]/45 bg-white/96 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#1a3a5a] shadow-lg backdrop-blur">
          {notice}
        </div>
      )}

      <header className="fixed top-0 z-50 w-full px-4 pt-3 md:px-6">
        <div
          className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between overflow-hidden rounded-[18px] border border-white/85 bg-white/58 px-4 shadow-[0_14px_36px_-14px_rgba(0,19,46,0.52)] ring-1 ring-[#9bb6d2]/45 backdrop-blur-2xl md:px-6"
          style={{
            backgroundImage:
              "linear-gradient(120deg, rgba(255,255,255,0.78), rgba(242,248,255,0.62))",
          }}
        >
          <Link href="/" className="font-heading text-[28px] font-bold leading-[0.84] tracking-[-0.03em] text-[#00152a]">
            <span className="block">Architectural</span>
            <span className="block">Curator</span>
          </Link>

          <nav className="hidden items-center gap-3 font-heading text-sm font-semibold tracking-tight md:flex lg:gap-6">
            <Link href="/" className="rounded-full px-3 py-1.5 text-[#244564] transition-colors hover:bg-white/78 hover:text-[#00152a]">
              Discover
            </Link>
            <Link href="/listings" className="rounded-full border border-white/90 bg-white/92 px-4 py-1.5 text-[#00152a] shadow-sm">
              Listings
            </Link>
            <Link href="/neighborhoods" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Neighborhoods
            </Link>
            <Link href="/workspace" className="rounded-full px-3 py-1.5 text-[#244564] transition-colors hover:bg-white/78 hover:text-[#00152a]">
              Intelligence
            </Link>
          </nav>

          <div className="flex items-center gap-2 md:gap-3">
            <button
              onClick={toggleSavedFilter}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                savedOnly
                  ? "border-[#173b64] bg-[#173b64] text-white"
                  : "border-white/80 bg-white/68 text-[#234562] hover:bg-white/90"
              }`}
              aria-label="Toggle saved listings"
            >
              <IconTune className="h-4.5 w-4.5" />
            </button>
            <button
              onClick={() => setNotice(`Saved search with ${filteredListings.length} properties`) }
              className="rounded-md border border-[#2f4f78]/60 bg-[#0e2a4e]/90 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em] text-white shadow-[0_8px_22px_-10px_rgba(14,42,78,0.75)] transition hover:bg-[#102a43]"
            >
              Save Search
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto px-4 pb-20 pt-24 md:px-6 md:pt-28">
        <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)_350px] xl:grid-cols-[280px_minmax(0,1fr)_430px]">
          <aside className="hidden h-fit rounded-2xl border border-[#ded8cd] bg-[#f7f3ed]/88 p-5 shadow-[0_14px_32px_-22px_rgba(34,41,49,0.3)] backdrop-blur lg:sticky lg:top-28 lg:block xl:p-6">
            <div className="mb-7">
              <h2 className="font-heading text-[34px] font-bold tracking-tight text-[#00152a]">Refine Gallery</h2>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.24em] text-[#5e6a79]">
                {loading && allListings.length === 0 ? "Loading..." : `${filteredListings.length} Properties Found`}
              </p>
              <p className={`mt-2 text-[11px] font-bold uppercase tracking-[0.13em] ${backendError ? "text-[#b45309]" : "text-[#466485]"}`}>
                {backendError ? backendError : "Connected to MongoDB listings"}
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <label htmlFor="location-input" className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-[#506177]">
                  Location
                </label>
                <input
                  id="location-input"
                  value={locationQuery}
                  onChange={(event) => setLocationQuery(event.target.value)}
                  className="w-full rounded-md border border-[#d6d0c5] bg-white px-3 py-2.5 text-sm text-[#1b3451] focus:border-[#7799c2] focus:outline-none"
                  placeholder="Search city or neighborhood"
                />
              </div>

              <div>
                <p className="mb-3 text-[26px] font-bold tracking-tight text-[#00152a]">Price Range</p>
                <input
                  type="range"
                  min={500}
                  max={50000}
                  step={250}
                  value={priceCap}
                  onChange={(event) => setPriceCap(Number(event.target.value))}
                  className="w-full accent-[#00152a]"
                />
                <div className="mt-2 flex items-center justify-between text-sm font-semibold text-[#506177]">
                  <span>$500k</span>
                  <span>{maxPriceLabel}</span>
                </div>
              </div>

              <div>
                <p className="mb-3 text-[26px] font-bold tracking-tight text-[#00152a]">Property Type</p>
                <div className="grid grid-cols-3 gap-2">
                  {propertyTypeFilters.map((type) => {
                    const isActive = activePropertyType === type.value;
                    return (
                      <button
                        key={type.value}
                        onClick={() => setActivePropertyType(type.value)}
                        className={`rounded-md px-2 py-2 text-xs font-bold tracking-wide transition ${
                          isActive
                            ? "bg-[#001c3d] text-white"
                            : "bg-white text-[#23384f] hover:bg-[#ece7dd]"
                        }`}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[26px] font-bold tracking-tight text-[#00152a]">Bedrooms</p>
                <div className="grid grid-cols-4 gap-2">
                  {bedroomOptions.map((option) => {
                    const isActive = minBedrooms === option;
                    return (
                      <button
                        key={option}
                        onClick={() => setMinBedrooms(option)}
                        className={`rounded-md px-2 py-2 text-xs font-bold transition ${
                          isActive
                            ? "bg-[#001c3d] text-white"
                            : "bg-white text-[#23384f] hover:bg-[#ece7dd]"
                        }`}
                      >
                        {option === 0 ? "Any" : `${option}+`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[26px] font-bold tracking-tight text-[#00152a]">Amenities</p>
                <div className="space-y-3">
                  {amenityFilters.map((amenity) => {
                    const checked = activeAmenities.includes(amenity);
                    return (
                      <label key={amenity} className="flex cursor-pointer items-center gap-3 text-[#3d4f65]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAmenity(amenity)}
                          className="h-4.5 w-4.5 accent-[#001c3d]"
                        />
                        <span className="text-lg leading-none">{amenity}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={clearAllFilters}
                className="w-full rounded-md bg-[#e0ddd7] px-4 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#001c3d] transition hover:bg-[#d2cec7]"
              >
                Clear All
              </button>
            </div>
          </aside>

          <section className="min-w-0">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#d8d4ce] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e16f38]">Market Active</p>
                <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-[#00152a] md:text-5xl">
                  {filteredListings.length} Curated Listings in {marketLabel}
                </h1>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-[#efe9df] p-1">
                <button
                  onClick={() => setViewMode("cards")}
                  className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] ${
                    viewMode === "cards"
                      ? "bg-white text-[#00152a]"
                      : "text-[#64768f]"
                  }`}
                >
                  Cards
                </button>
                <button
                  onClick={() => setViewMode("compact")}
                  className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] ${
                    viewMode === "compact"
                      ? "bg-white text-[#00152a]"
                      : "text-[#64768f]"
                  }`}
                >
                  Compact
                </button>
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#60748d]">
                Favorites: {favorites.length}
              </p>

              <select
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as SortMode)}
                className="rounded-md border border-[#d7d0c5] bg-white px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#3d4f65] focus:border-[#7698c0] focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="price-high">Price: High to Low</option>
                <option value="price-low">Price: Low to High</option>
              </select>
            </div>

            {loading && allListings.length === 0 ? (
              <div className="rounded-2xl border border-[#e2dcd2] bg-white/80 p-8 text-center">
                <p className="text-sm font-semibold text-[#40566f]">Loading live listings from MongoDB...</p>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cad5e2] bg-white/80 p-10 text-center">
                <p className="text-sm font-semibold text-[#40566f]">No listings match the current filters.</p>
                <button
                  onClick={clearAllFilters}
                  className="mt-4 rounded-md bg-[#001c3d] px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className={viewMode === "cards" ? "space-y-6" : "space-y-3"}>
                {filteredListings.map((listing, index) => {
                  const isFavorite = favorites.includes(listing.id);

                  if (viewMode === "compact") {
                    return (
                      <article key={listing.id} className="rounded-xl border border-[#e2dcd2] bg-white p-3 shadow-[0_12px_24px_-20px_rgba(0,21,42,0.45)]">
                        <div className="grid grid-cols-[98px_minmax(0,1fr)_auto] items-center gap-3">
                          <img alt={listing.title} className="h-18 w-full rounded-lg object-cover" src={listing.image} />
                          <div className="min-w-0">
                            <h2 className="truncate font-heading text-lg font-bold text-[#00152a]">{listing.title}</h2>
                            <p className="truncate text-sm text-[#4f627a]">{listing.location}</p>
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#70839a]">
                              {listing.propertyType} - {formatDaysAgo(listing.daysAgo)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <p className="font-numeric text-lg font-semibold text-[#001c3d]">{listing.price}</p>
                            <button
                              onClick={() => toggleFavorite(listing.id)}
                              className={`rounded-lg p-2 ${
                                isFavorite
                                  ? "bg-[#001c3d] text-white"
                                  : "bg-[#f0ece3] text-[#344a62]"
                              }`}
                              aria-label="Toggle favorite"
                            >
                              <IconHeart className="h-4 w-4" filled={isFavorite} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article key={listing.id} className="overflow-hidden rounded-2xl border border-[#e2dcd2] bg-white shadow-[0_20px_44px_-28px_rgba(0,21,42,0.35)]">
                      <div className="grid lg:grid-cols-[minmax(330px,46%)_1fr]">
                        <Link href={`/listings/${listing.id}`} className="relative block h-80 sm:h-96 lg:h-full">
                          <img alt={listing.title} className="h-full w-full object-cover" src={listing.image} />
                          <div className="absolute left-5 top-5 flex items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] ${
                              listing.verified
                                ? "bg-[#9ff5c1] text-[#0d7346]"
                                : "bg-[#ffe2d5] text-[#8b3508]"
                            }`}>
                              {listing.verified ? "Verified" : "Pending"}
                            </span>
                            {index === 0 && (
                              <span className="rounded-full bg-[#ffd9c8] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#5a1f05]">
                                New Acquisition
                              </span>
                            )}
                          </div>
                          <button
                            onClick={(event) => {
                              event.preventDefault();
                              toggleFavorite(listing.id);
                            }}
                            className={`absolute bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-2xl shadow-[0_16px_20px_-16px_rgba(0,0,0,0.45)] backdrop-blur ${
                              isFavorite
                                ? "bg-[#001c3d] text-white"
                                : "bg-white/92 text-[#152844]"
                            }`}
                            aria-label="Toggle favorite"
                          >
                            <IconHeart className="h-5 w-5" filled={isFavorite} />
                          </button>
                        </Link>

                        <div className="flex flex-col justify-between p-6 lg:p-7">
                          <div>
                            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#677b92]">{formatDaysAgo(listing.daysAgo)}</p>
                                <h2 className="mt-2 font-heading text-[42px] font-bold leading-[0.95] tracking-tight text-[#00152a]">
                                  {listing.title}
                                </h2>
                              </div>
                              <p className="font-numeric text-4xl font-semibold tracking-tight text-[#00152a]">{listing.price}</p>
                            </div>

                            <p className="mb-4 inline-flex items-center gap-2 text-lg text-[#465970]">
                              <IconLocation className="h-4.5 w-4.5" />
                              {listing.location}
                            </p>

                            <div className="mb-7 flex flex-wrap gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#4b5f77]">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efebe3] px-3 py-1.5">
                                <IconBed className="h-4 w-4" />
                                {listing.beds}
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efebe3] px-3 py-1.5">
                                <IconBath className="h-4 w-4" />
                                {listing.baths}
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efebe3] px-3 py-1.5">
                                <IconArea className="h-4 w-4" />
                                {listing.area}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <Link
                              href={`/listings/${listing.id}`}
                              className="rounded-xl bg-[#001c3d] px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#0e2a4e]"
                            >
                              View Details
                            </Link>
                            <button
                              onClick={() => setNotice(`Tour request started for ${listing.title}`)}
                              className="rounded-xl bg-[#ffe0d3] px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#5a1f05] transition hover:bg-[#ffd3c1]"
                            >
                              Schedule Tour
                            </button>
                            <button
                              onClick={() => setNotice(`Link copied for ${listing.title}`)}
                              className="rounded-xl bg-[#ece7df] px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#445972] transition hover:bg-[#e1dbd2]"
                            >
                              Share
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="relative hidden self-start lg:sticky lg:top-28 lg:block lg:h-[calc(100vh-8.5rem)]">
            <div className="absolute inset-0 overflow-hidden rounded-2xl bg-[#dce9f8]">
              <img
                className="h-full w-full object-cover opacity-90 saturate-150 brightness-105 transition-transform duration-300"
                style={{ transform: `scale(${mapZoom})` }}
                alt="Stylized architectural map view of a high-end coastal neighborhood"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA4TmCVUmj_6A9vzy4kAgnw63NrDPldXZUMvyPrn4z6suWF1NN0NEn-eAGi9E1PiFwkUIyLaNt7Y4VAw8AmufCDTRQp-Sth0-KvlgKqsvwDojLANhHeisI6t0Y4aul5aa-J96WtgeY-dOTmMYaQ4NAAwj3pqzfypI0LhLEOJUVSo2JsFECdeiTMIyw5eTpKWKwcLdHJQjMP6YKK2ejNtEVMIrorOv1advB2hXjD1udw9q2082JRoMZ4Wf7NGqL7Q1EP2UeRrsbOPBSX"
              />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_18%,rgba(123,196,255,0.26),transparent_42%),radial-gradient(circle_at_82%_78%,rgba(18,201,175,0.2),transparent_38%)]" />

              {mapListings.map((listing) => {
                const isActive = listing.id === activeMapListingId;
                return (
                  <div key={listing.id} className="absolute" style={{ top: listing.mapTop, left: listing.mapLeft }}>
                    <button
                      onClick={() => {
                        setActiveMapListingId(listing.id);
                        setShowMapCard(true);
                      }}
                      className={`relative rounded-full px-3 py-1.5 text-xs font-bold shadow-lg transition-transform hover:scale-110 ${
                        isActive
                          ? "bg-[#001c3d] text-white shadow-2xl"
                          : "bg-[#fff4e7] text-[#8b3a04]"
                      }`}
                    >
                      {formatPinPrice(listing.priceValue)}
                      <span
                        className={`absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 ${
                          isActive
                            ? "bg-[#001c3d]"
                            : "bg-[#fff4e7]"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}

              <div className="absolute bottom-7 right-6 flex flex-col gap-2">
                <button
                  onClick={() => setMapZoom((current) => Math.min(current + 0.08, 1.45))}
                  className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/95 text-[#001c3d] shadow-xl transition-colors hover:bg-[#001c3d] hover:text-white"
                  aria-label="Zoom in"
                >
                  <IconPlus className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => setMapZoom((current) => Math.max(current - 0.08, 1))}
                  className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/95 text-[#001c3d] shadow-xl transition-colors hover:bg-[#001c3d] hover:text-white"
                  aria-label="Zoom out"
                >
                  <IconMinus className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => {
                    if (mapListings[0]) {
                      setActiveMapListingId(mapListings[0].id);
                    }
                    setShowMapCard(true);
                    setMapZoom(1);
                  }}
                  className="mt-4 flex h-12 w-12 items-center justify-center rounded-lg bg-white/95 text-[#001c3d] shadow-xl transition-colors hover:bg-[#001c3d] hover:text-white"
                  aria-label="Reset map focus"
                >
                  <IconTarget className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {showMapCard && activeMapListing && (
              <div className="absolute bottom-6 left-1/2 flex w-[90%] -translate-x-1/2 gap-4 rounded-xl border border-[#cfd7e1]/35 bg-white/96 p-4 shadow-2xl backdrop-blur">
                <img
                  className="h-24 w-24 rounded-lg object-cover"
                  alt={`Preview for ${activeMapListing.title}`}
                  src={activeMapListing.image}
                />

                <div className="flex flex-1 flex-col justify-center">
                  <h4 className="font-heading text-lg font-bold leading-tight text-[#001c3d]">{activeMapListing.title}</h4>
                  <p className="mt-1 text-xs font-semibold text-[#4e6076]">{activeMapListing.price}</p>
                  <div className="mt-2 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#6a7b8f]">
                    <span>{activeMapListing.beds} Beds</span>
                    <span>{activeMapListing.baths} Baths</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowMapCard(false)}
                  className="self-start text-[#8a97aa] transition-colors hover:text-[#001c3d]"
                  aria-label="Close map card"
                >
                  <IconClose className="h-4.5 w-4.5" />
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <nav className="fixed bottom-4 left-1/2 z-30 flex w-[min(94vw,420px)] -translate-x-1/2 items-center justify-between rounded-full bg-[#00152a] px-4 py-2 text-white shadow-2xl lg:hidden">
        <button
          onClick={() => setNotice("Open desktop view for full filters")}
          className="flex min-w-16 flex-col items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
        >
          <IconFilter className="h-5 w-5" />
          <span>Filters</span>
        </button>
        <button
          onClick={() => setNotice("Map mode is active on desktop")}
          className="flex min-w-16 flex-col items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
        >
          <IconMap className="h-5 w-5" />
          <span>Map</span>
        </button>
        <button
          onClick={toggleSavedFilter}
          className={`flex min-w-16 flex-col items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
            savedOnly ? "bg-white/20" : ""
          }`}
        >
          <IconHeart className="h-5 w-5" filled={savedOnly} />
          <span>Saved</span>
        </button>
        <button
          onClick={() => setNotice("Messaging opens from the workspace panel")}
          className="flex min-w-16 flex-col items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
        >
          <IconChat className="h-5 w-5" />
          <span>Message</span>
        </button>
      </nav>
    </div>
  );
}
