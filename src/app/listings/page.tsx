"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { SiteHeader } from "@/components/common/SiteHeader";
import { apiRequest } from "@/lib/client/api";
import styles from "./page.module.css";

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

const mapLocationBackgroundImages = [
  "/GoogleMapTA.webp",
];

const mapSlots = [
  { top: "24%", left: "40%" },
  { top: "38%", left: "61%" },
  { top: "53%", left: "30%" },
  { top: "27%", left: "68%" },
  { top: "44%", left: "46%" },
  { top: "62%", left: "54%" },
  { top: "19%", left: "57%" },
  { top: "33%", left: "26%" },
  { top: "48%", left: "72%" },
  { top: "58%", left: "41%" },
  { top: "68%", left: "28%" },
  { top: "72%", left: "63%" },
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

function IconTune({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="6" r="1.8" fill="currentColor" />
      <circle cx="15" cy="12" r="1.8" fill="currentColor" />
      <circle cx="11" cy="18" r="1.8" fill="currentColor" />
    </svg>
  );
}

function IconHeart({ className = styles.icon20, filled = false }: HeartIconProps) {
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

function IconLocation({ className = styles.icon18 }: BaseIconProps) {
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

function IconBed({ className = styles.icon18 }: BaseIconProps) {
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

function IconBath({ className = styles.icon18 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 12h16v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-3Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 12V7.6a1.6 1.6 0 0 1 3.2 0V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconArea({ className = styles.icon18 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M5 5h14v14H5z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 9h6v6H9z" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2 2" />
    </svg>
  );
}

function IconFilter({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6h16l-6 7v5l-4-2v-3L4 6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function IconMap({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 6.5 9.5 4l5 2 5.5-2v13.5L14.5 20l-5-2L4 20V6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9.5 4v14M14.5 6v14" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconChat({ className = styles.icon20 }: BaseIconProps) {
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

function IconPlus({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconMinus({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconTarget({ className = styles.icon20 }: BaseIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconClose({ className = styles.icon16 }: BaseIconProps) {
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
  const [currentPage, setCurrentPage] = useState(1);
  const [mapZoom, setMapZoom] = useState(1);
  const [activeMapListingId, setActiveMapListingId] = useState("");
  const [showMapCard, setShowMapCard] = useState(true);
  const [mapBackgroundSeed, setMapBackgroundSeed] = useState(0);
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
        setMapBackgroundSeed(Math.floor(Math.random() * mapLocationBackgroundImages.length));
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Failed to load listings from backend", error);
        setBackendError("MongoDB is not available. Showing local fallback listings.");
        setAllListings(fallbackListings);
        setMapBackgroundSeed(Math.floor(Math.random() * mapLocationBackgroundImages.length));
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

  const listingsPerPage = viewMode === "cards" ? 6 : 12;

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / listingsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startListingIndex = (safeCurrentPage - 1) * listingsPerPage;
  const endListingIndex = startListingIndex + listingsPerPage;

  const paginatedListings = useMemo(
    () => filteredListings.slice(startListingIndex, endListingIndex),
    [filteredListings, startListingIndex, endListingIndex],
  );

  const mapListings = useMemo(() => paginatedListings.slice(0, 8), [paginatedListings]);

  const resolvedMapListingId =
    mapListings.find((listing) => listing.id === activeMapListingId)?.id || mapListings[0]?.id || "";

  const activeMapListing =
    mapListings.find((listing) => listing.id === resolvedMapListingId) || null;

  const shouldForceOpenMapCard =
    mapListings.length > 0 && resolvedMapListingId !== activeMapListingId;

  const isMapCardVisible = showMapCard || shouldForceOpenMapCard;

  const activeMapBackgroundImage =
    mapLocationBackgroundImages[
      (mapBackgroundSeed + safeCurrentPage - 1) % mapLocationBackgroundImages.length
    ];

  const pageStartLabel = filteredListings.length === 0 ? 0 : startListingIndex + 1;
  const pageEndLabel = Math.min(endListingIndex, filteredListings.length);

  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 1) {
      return [1];
    }

    const maxVisiblePages = 5;
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    let startPage = Math.max(1, safeCurrentPage - 2);
    let endPage = startPage + maxVisiblePages - 1;

    if (endPage > totalPages) {
      endPage = totalPages;
      startPage = endPage - maxVisiblePages + 1;
    }

    return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
  }, [safeCurrentPage, totalPages]);

  const goToPage = (page: number) => {
    const clampedPage = Math.min(totalPages, Math.max(1, page));
    setCurrentPage(clampedPage);
  };

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleAmenity = (amenity: string) => {
    setCurrentPage(1);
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
    setCurrentPage(1);
    setSortMode("newest");
    setViewMode("cards");
    setNotice("Filters reset");
  };

  const toggleSavedFilter = () => {
    setCurrentPage(1);
    setSavedOnly((current) => {
      const next = !current;
      setNotice(next ? "Showing saved properties" : "Showing all properties");
      return next;
    });
  };

  const marketLabel = locationQuery.trim() || "All Markets";
  const maxPriceLabel = priceCap >= 1000 ? `$${(priceCap / 1000).toFixed(0)}M` : `$${priceCap}k`;

  return (
    <div className={styles.page}>
      {notice && (
        <div className={styles.noticeToast}>
          {notice}
        </div>
      )}

      <SiteHeader
        activePath="/listings"
        rightSlot={(
          <>
            <button
              onClick={toggleSavedFilter}
              className={`${styles.savedToggle} ${savedOnly ? styles.savedToggleActive : ""}`}
              aria-label="Toggle saved listings"
            >
              <IconTune />
            </button>
            <button
              onClick={() => setNotice(`Saved search with ${filteredListings.length} properties`)}
              className={`${styles.saveSearchButton} ${styles.glassFx}`}
            >
              <span className={styles.glassFxLabel}>Save Search</span>
            </button>
          </>
        )}
      />

      <main className={styles.main}>
        <div className={styles.layoutGrid}>
          <aside className={styles.filtersAside}>
            <div className={styles.filtersHeader}>
              <h2 className={styles.filtersTitle}>Refine Gallery</h2>
              <p className={styles.filtersStats}>
                {loading && allListings.length === 0 ? "Loading..." : `${filteredListings.length} Properties Found`}
              </p>
              <p className={`${styles.filtersStatus} ${backendError ? styles.filtersStatusError : styles.filtersStatusOk}`}>
                {backendError ? backendError : "Connected to MongoDB listings"}
              </p>
            </div>

            <div className={styles.filterSections}>
              <div className={styles.filterGroup}>
                <label htmlFor="location-input" className={styles.filterLabel}>
                  Location
                </label>
                <input
                  id="location-input"
                  value={locationQuery}
                  onChange={(event) => {
                    setCurrentPage(1);
                    setLocationQuery(event.target.value);
                  }}
                  className={styles.filterInput}
                  placeholder="Search city or neighborhood"
                />
              </div>

              <div className={styles.filterGroup}>
                <p className={styles.filterGroupTitle}>Price Range</p>
                <input
                  type="range"
                  min={500}
                  max={50000}
                  step={250}
                  value={priceCap}
                  onChange={(event) => {
                    setCurrentPage(1);
                    setPriceCap(Number(event.target.value));
                  }}
                  className={styles.priceRangeInput}
                />
                <div className={styles.priceRangeValues}>
                  <span>$500k</span>
                  <span>{maxPriceLabel}</span>
                </div>
              </div>

              <div className={styles.filterGroup}>
                <p className={styles.filterGroupTitle}>Property Type</p>
                <div className={styles.typeGrid}>
                  {propertyTypeFilters.map((type) => {
                    const isActive = activePropertyType === type.value;
                    return (
                      <button
                        key={type.value}
                        onClick={() => {
                          setCurrentPage(1);
                          setActivePropertyType(type.value);
                        }}
                        className={`${styles.filterOptionButton} ${isActive ? styles.filterOptionButtonActive : ""}`}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.filterGroup}>
                <p className={styles.filterGroupTitle}>Bedrooms</p>
                <div className={styles.bedroomGrid}>
                  {bedroomOptions.map((option) => {
                    const isActive = minBedrooms === option;
                    return (
                      <button
                        key={option}
                        onClick={() => {
                          setCurrentPage(1);
                          setMinBedrooms(option);
                        }}
                        className={`${styles.filterOptionButton} ${isActive ? styles.filterOptionButtonActive : ""}`}
                      >
                        {option === 0 ? "Any" : `${option}+`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.filterGroup}>
                <p className={styles.filterGroupTitle}>Amenities</p>
                <div className={styles.amenityList}>
                  {amenityFilters.map((amenity) => {
                    const checked = activeAmenities.includes(amenity);
                    return (
                      <label key={amenity} className={styles.amenityLabel}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAmenity(amenity)}
                          className={styles.amenityCheckbox}
                        />
                        <span className={styles.amenityText}>{amenity}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={clearAllFilters}
                className={styles.clearFiltersButton}
              >
                Clear All
              </button>
            </div>
          </aside>

          <section className={styles.listingsSection}>
            <div className={styles.listingsHeader}>
              <div>
                <p className={styles.marketEyebrow}>Market Active</p>
                <h1 className={styles.marketTitle}>
                  {filteredListings.length} Curated Listings in {marketLabel}
                </h1>
              </div>

              <div className={styles.viewModeToggle}>
                <button
                  onClick={() => {
                    setCurrentPage(1);
                    setViewMode("cards");
                  }}
                  className={`${styles.viewModeButton} ${viewMode === "cards" ? styles.viewModeButtonActive : ""}`}
                >
                  Cards
                </button>
                <button
                  onClick={() => {
                    setCurrentPage(1);
                    setViewMode("compact");
                  }}
                  className={`${styles.viewModeButton} ${viewMode === "compact" ? styles.viewModeButtonActive : ""}`}
                >
                  Compact
                </button>
              </div>
            </div>

            <div className={styles.listingsMetaRow}>
              <p className={styles.favoritesCount}>
                Favorites: {favorites.length}
              </p>

              <select
                value={sortMode}
                onChange={(event) => {
                  setCurrentPage(1);
                  setSortMode(event.target.value as SortMode);
                }}
                className={styles.sortSelect}
              >
                <option value="newest">Newest</option>
                <option value="price-high">Price: High to Low</option>
                <option value="price-low">Price: Low to High</option>
              </select>
            </div>

            {loading && allListings.length === 0 ? (
              <div className={styles.loadingCard}>
                <p className={styles.loadingText}>Loading live listings from MongoDB...</p>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className={styles.emptyCard}>
                <p className={styles.emptyText}>No listings match the current filters.</p>
                <button
                  onClick={clearAllFilters}
                  className={styles.resetFiltersButton}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className={viewMode === "cards" ? styles.cardsStack : styles.compactStack}>
                {paginatedListings.map((listing, index) => {
                  const isFavorite = favorites.includes(listing.id);
                  const amenityPreview = listing.amenities.slice(0, 2);

                  if (viewMode === "compact") {
                    return (
                      <article key={listing.id} className={styles.compactCard}>
                        <div className={styles.compactCardGrid}>
                          <img alt={listing.title} className={styles.compactImage} src={listing.image} />
                          <div className={styles.compactInfo}>
                            <h2 className={styles.compactTitle}>{listing.title}</h2>
                            <p className={styles.compactLocation}>{listing.location}</p>
                            <p className={styles.compactMeta}>
                              {listing.propertyType} | {formatDaysAgo(listing.daysAgo)}
                            </p>
                          </div>
                          <div className={styles.compactActions}>
                            <p className={styles.compactPrice}>{listing.price}</p>
                            <button
                              onClick={() => toggleFavorite(listing.id)}
                              className={`${styles.compactFavoriteButton} ${isFavorite ? styles.compactFavoriteActive : styles.compactFavoriteInactive}`}
                              aria-label="Toggle favorite"
                            >
                              <IconHeart className={styles.icon16} filled={isFavorite} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article key={listing.id} className={styles.listingCard}>
                      <div className={`${styles.listingCardGrid} ${styles.glassFx} ${styles.glassFxCard}`}>
                        <Link href={`/listings/${listing.id}`} className={styles.listingMediaLink}>
                          <img
                            alt={listing.title}
                            className={styles.listingImage}
                            src={listing.image}
                          />
                          <div className={styles.listingImageOverlay} />

                          <div className={styles.listingTopBadges}>
                            <span className={`${styles.listingBadge} ${listing.verified ? styles.listingBadgeVerified : styles.listingBadgePending}`}>
                              {listing.verified ? "Verified" : "Pending"}
                            </span>
                            {index === 0 && (
                              <span className={styles.listingNewBadge}>
                                New Acquisition
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(event) => {
                              event.preventDefault();
                              toggleFavorite(listing.id);
                            }}
                            className={`${styles.listingHeartButton} ${isFavorite ? styles.listingHeartActive : styles.listingHeartInactive}`}
                            aria-label="Toggle favorite"
                          >
                            <IconHeart filled={isFavorite} />
                          </button>
                        </Link>

                        <div className={styles.listingBody}>
                          <div className={styles.listingBodyTop}>
                            <div className={styles.listingMetaLine}>
                              <p className={styles.listingDays}>
                                {formatDaysAgo(listing.daysAgo)}
                              </p>
                              <span className={styles.listingTypeChip}>
                                {listing.propertyType}
                              </span>
                            </div>

                            <h2 className={styles.listingTitle}>
                              {listing.title}
                            </h2>

                            <p className={styles.listingPrice}>
                              {listing.price}
                            </p>

                            <p className={styles.listingLocation}>
                              <IconLocation />
                              {listing.location}
                            </p>

                            <div className={styles.listingSpecRow}>
                              <span className={styles.listingSpecChip}>
                                <IconBed className={styles.icon16} />
                                {listing.beds}
                              </span>
                              <span className={styles.listingSpecChip}>
                                <IconBath className={styles.icon16} />
                                {listing.baths}
                              </span>
                              <span className={styles.listingSpecChip}>
                                <IconArea className={styles.icon16} />
                                {listing.area}
                              </span>
                            </div>

                            {amenityPreview.length > 0 && (
                              <div className={styles.amenityPreview}>
                                {amenityPreview.map((amenity) => (
                                  <span
                                    key={`${listing.id}-${amenity}`}
                                    className={styles.amenityChip}
                                  >
                                    {amenity}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className={styles.listingActions}>
                            <Link
                              href={`/listings/${listing.id}`}
                              className={styles.detailsButton}
                            >
                              View Details
                            </Link>
                            <button
                              onClick={() => setNotice(`Tour request started for ${listing.title}`)}
                              className={styles.tourButton}
                            >
                              Schedule Tour
                            </button>
                            <button
                              onClick={() => setNotice(`Link copied for ${listing.title}`)}
                              className={styles.shareButton}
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

            {filteredListings.length > 0 && totalPages > 1 && (
              <div className={styles.paginationBar}>
                <p className={styles.paginationMeta}>
                  Showing {pageStartLabel}-{pageEndLabel} of {filteredListings.length} listings
                </p>

                <div className={styles.paginationControls}>
                  <button
                    onClick={() => goToPage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    className={styles.paginationArrow}
                  >
                    Previous
                  </button>

                  {visiblePageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      onClick={() => goToPage(pageNumber)}
                      className={`${styles.paginationNumber} ${safeCurrentPage === pageNumber ? styles.paginationNumberActive : ""}`}
                    >
                      {pageNumber}
                    </button>
                  ))}

                  <button
                    onClick={() => goToPage(safeCurrentPage + 1)}
                    disabled={safeCurrentPage === totalPages}
                    className={styles.paginationArrow}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className={styles.mapSection}>
            <div className={styles.mapSurface}>
              <img
                className={styles.mapImage}
                style={{ transform: `scale(${mapZoom})` }}
                alt={activeMapListing ? `Map spotlight for ${activeMapListing.title}` : "Property map spotlight"}
                src={activeMapBackgroundImage}
              />
              <div className={styles.mapOverlay} />

              {mapListings.map((listing) => {
                const isActive = listing.id === resolvedMapListingId;
                return (
                  <div key={listing.id} className={styles.mapPinWrap} style={{ top: listing.mapTop, left: listing.mapLeft }}>
                    <button
                      onClick={() => {
                        setActiveMapListingId(listing.id);
                        setShowMapCard(true);
                      }}
                      className={`${styles.mapPin} ${isActive ? styles.mapPinActive : styles.mapPinInactive}`}
                    >
                      {formatPinPrice(listing.priceValue)}
                      <span
                        className={`${styles.mapPinCaret} ${isActive ? styles.mapPinCaretActive : styles.mapPinCaretInactive}`}
                      />
                    </button>
                  </div>
                );
              })}

              <div className={styles.mapControls}>
                <button
                  onClick={() => setMapZoom((current) => Math.min(current + 0.08, 1.45))}
                  className={styles.mapControlButton}
                  aria-label="Zoom in"
                >
                  <IconPlus />
                </button>
                <button
                  onClick={() => setMapZoom((current) => Math.max(current - 0.08, 1))}
                  className={styles.mapControlButton}
                  aria-label="Zoom out"
                >
                  <IconMinus />
                </button>
                <button
                  onClick={() => {
                    if (mapListings[0]) {
                      setActiveMapListingId(mapListings[0].id);
                    }
                    setShowMapCard(true);
                    setMapZoom(1);
                  }}
                  className={`${styles.mapControlButton} ${styles.mapControlReset}`}
                  aria-label="Reset map focus"
                >
                  <IconTarget />
                </button>
              </div>
            </div>

            {isMapCardVisible && activeMapListing && (
              <div className={styles.mapCard}>
                <img
                  className={styles.mapCardImage}
                  alt={`Preview for ${activeMapListing.title}`}
                  src={activeMapListing.image}
                />

                <div className={styles.mapCardContent}>
                  <h4 className={styles.mapCardTitle}>{activeMapListing.title}</h4>
                  <p className={styles.mapCardPrice}>{activeMapListing.price}</p>
                  <div className={styles.mapCardMeta}>
                    <span>{activeMapListing.beds} Beds</span>
                    <span>{activeMapListing.baths} Baths</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowMapCard(false)}
                  className={styles.mapCardCloseButton}
                  aria-label="Close map card"
                >
                  <IconClose />
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <nav className={styles.mobileNav}>
        <button
          onClick={() => setNotice("Open desktop view for full filters")}
          className={styles.mobileNavButton}
        >
          <IconFilter />
          <span className={styles.mobileNavLabel}>Filters</span>
        </button>
        <button
          onClick={() => setNotice("Map mode is active on desktop")}
          className={styles.mobileNavButton}
        >
          <IconMap />
          <span className={styles.mobileNavLabel}>Map</span>
        </button>
        <button
          onClick={toggleSavedFilter}
          className={`${styles.mobileNavButton} ${savedOnly ? styles.mobileNavButtonActive : ""}`}
        >
          <IconHeart filled={savedOnly} />
          <span className={styles.mobileNavLabel}>Saved</span>
        </button>
        <button
          onClick={() => setNotice("Messaging opens from the workspace panel")}
          className={styles.mobileNavButton}
        >
          <IconChat />
          <span className={styles.mobileNavLabel}>Message</span>
        </button>
      </nav>
    </div>
  );
}
