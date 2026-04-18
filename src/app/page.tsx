import Link from "next/link";

import { SiteHeader } from "@/components/common/SiteHeader";
import { connectToDatabase } from "@/lib/mongodb";
import { PropertyModel } from "@/models/Property";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

const heroMapImage =
  "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1800";

const trustImage =
  "https://images.pexels.com/photos/6285108/pexels-photo-6285108.jpeg?auto=compress&cs=tinysrgb&w=1200";

type BadgeTone = "verified" | "featured";

type HomeListingCard = {
  id: string;
  title: string;
  location: string;
  price: string;
  meta: string;
  badge: string;
  badgeTone: BadgeTone;
  image: string;
};

type HomeCollectionCard = {
  title: string;
  count: string;
  image: string;
};

type HomePropertyRecord = {
  _id: unknown;
  title?: string;
  price?: number;
  currency?: string;
  bedrooms?: number;
  bathrooms?: number;
  areaSqft?: number;
  propertyType?: string;
  freshnessScore?: number;
  verified?: boolean;
  address?: {
    city?: string;
    neighborhood?: string;
  };
  media?: Array<{ url?: string }>;
};

const fallbackListings: HomeListingCard[] = [
  {
    id: "obsidian-pavilion",
    title: "The Obsidian Pavilion",
    location: "Beverly Crest, Los Angeles",
    price: "$12,450,000",
    meta: "4 bed | 5 bath | 6,200 sqft",
    badge: "Verified Property",
    badgeTone: "verified",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAmeliu8thBEl0HxVrXVIh03osbm3od_VBCEWYEVswc-q7yAWeHnu4c9lr07POS39dRp1BcX5wIJ6GsLDjNtdt4IroGIVYLWpYdtCC245kbiTrqoGlyEnKKFpAFhr8ZtU_EYc6sYRCxHmV_Ey3vrCz2Rfa5PcnwzxmLDqfCN7DyemqcmAnQUizKMCpThEURSLZWiT2bacvjPsiKUplnLQ0zY_yYKDQji2UvTDMSKkUmzV_zhSkICkvfwtIJ6L7io9_RrGyMotnyaehn",
  },
  {
    id: "canyon-monolith",
    title: "Canyon Monolith",
    location: "Silver Lake, CA",
    price: "$4,200,000",
    meta: "3 bed | 2 bath | 3,100 sqft",
    badge: "Featured",
    badgeTone: "featured",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCrsYJDn-0ezcEuO0mi-1E8fuPpaa-4KVF1piB6ZyhbpI-ubIXs2qokwWTpD74SHG9dDU-hSm15Pa4KwCe_nMxNZViphHTzyMI3ZcqMvF-VFsb9GE8DuFPUPqiAIwZ97Csl077RlwfHoxSDb7_CNFBvoxjS0NQvJWuJQIjj_fOGvXkLHsdU9OKsvOgULJQ3XmAsTHudGHJ8WUGGivnuZ1vRivV5CSE4-lWy1MSswT-k4PDuZXSnPGIRK5Q8TkoWmd61OryDH9L9Yc6c",
  },
  {
    id: "glass-house-estate",
    title: "Glass House Estate",
    location: "Trousdale Estates, CA",
    price: "$8,900,000",
    meta: "5 bed | 6 bath | 5,400 sqft",
    badge: "Verified Property",
    badgeTone: "verified",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBg-Zyf5R0kVLrs2g05zb3PpA2Bbf36Z5ZrbikVrfCfDAp-NAVg2x92fk-nK6_-FQVKsv5mSREQxGh7rqzilI4oXV65oa_lz04pnH17BaCBdcF4FiO0QQ4l4K4P-PoGjcF9DXDB3Xq08LdmX6OuL6ckH1uH5tlpqMTzOVZjppqBxDBfn57ajBge5iKBm5kWPEhpPi0WHU0J7wd1DiIipRsmwJXaAJ_y_0kOuxA46GQ4IhfiarLb-VSFCfPpGoe-6Hli6mfR1rfBN61T",
  },
];

const fallbackCollections: HomeCollectionCard[] = [
  {
    title: "Desert Modernism",
    count: "24 Properties",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuD7NenqxerZsUt9bznDt6Y7W1K54n0mcS-8IO95MYaCC6DUPds-dsufyLM06jKb5p8Wl_EYLkDzqrNAlkjXXgS8s22ReTEw5ez3FzRgEgWBXtiHVRvsm57NAEjzm87_qup0ugTIHgde_Zzlk2vhptC-6YenRdIlcjps4JKCcJ_GxSewS-OreHpeuI6UhxSeubR5xcTAkayl415YFxNveQn8dJdRLw8BMR5EJiiscwS2LHg10SgUZSIa9Fr7eBuHKiLjcT7g7d4yIX_w",
  },
  {
    title: "Heritage Restored",
    count: "18 Properties",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCB8mmwrjhN-24ldJtuGvZ55BjIZJTjcsKFISr5x9cFeyeIqAuyG90Hc6oFInh-y56JsrVzpzifXO0KjXJh1rV8ccAupKrVJluzAdixPcz_WX6XFS9dH746H1uL41c7Lp0vqd97S8CaMAEwTozDyWo-AO8JDDts-j-1-OH-y_JJNo_vbkXY1F4BzsQfIQsRG_LGSWUYjrSC78DYJEuM4UDA3MPF3PYvEt3A-eGReXnOIvZiFxToKv-EKVQ6uWvtaCVQZZFEG-JZbbak",
  },
  {
    title: "Urban Brutalism",
    count: "31 Properties",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDgCCSaJCcR-kcKI6-YimDZqNBhdYUjdXRAqNnZWC63YdAsLRntl_rxCNBYFtlZhZp3aghngvA4K_bbM7Q4prFptdXruKC1UbSBMR2VPXYFaSwtyLQ-N2vlro9lcjDuTGJDB1APaAEFjaWahNPjKZMRZhiiW3SKBVfztfjNEsZ-Nl4oWxYeBs0yHZV-PXF36JyM7nfGFJX9Xp9UNxqXWCZHOm9rRn4H44iVA5qv2ntJKHS2fC6xD8331v4kiD46g1tYjzcmEbo-h0XH",
  },
  {
    title: "Coastal Sanctuaries",
    count: "12 Properties",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA04lk-dCzxoAWGKPh9bnGI2IHGx5w0CLP8dr8CwaW1JICs_JkhtwRQ2CX_znpMFXmVUBP3-QCCPnhWtFKBZTrgNHeDturxatTTYc3fBGASDvr1A33lecWzSI49F4gBxI8NmKYYzyEBu5w3qfm5m1C9NQfZOfqGCGg2CgYytFVHu1Wc4mWThtCkH7X9GbgHCMmB-UJRbJGg3iO4VJkWDgyaxslLZHvkl19tPPPnFwII05Fm_-q7bOWV5D6Sxp2LemrlmhFpynSi0TUL",
  },
];

const conciergeAvatars = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuD98IJwkjr0MV2BCB1GnDyMIKrHumdo5a1Jk6J7ypSI1B4oActugruZNZZdff3hHo370vFHsFTw1zfJjAYZTJbHTDLjnScD69wECGXf6ZZh3xvEfWlocSWu1NE4sL0tLWmfxHqChglvVV2nnFFZvuyJS4vmg99D8UTmSxngp6C1grE5_LDGOImzPq-Hy_nUqZyVGNveRoN44U9BRaUT6IrZluCYlnbMBmWdtU_nYQGIAeA302gRbgpUWHw2p3mkesBA1MWb8-uMBlhX",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCekoIOdYM2YeVaCBCSiXtUH_8Xikuna-ID53E40iVfxxQps45vBCUnekykJ6MAcoKJwZWVAJWIYB_C3fufc_G8A10sdfo3xYW1bd8ebVDe0s1sw3rx86TsjZQ51oZ853Met1S1wAaU24JdWkOlp2SKpZOWPirm8lP-ScXz6fI8d6yPrG_GK_ddEdFcLwEeHsDxJxQAY5LGowZzJsiPKTcczs-dPJL3mYXxGXVemX9nT-gTngy6BYZTte3R23LWu-prY1YqYQPOrH0y",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAX_07HBCVY7qMORSnM_Wh9kgJib0_a3y_jr4P_ZIWdJ6juUwIBlD9MZq9cy6amOUvqc-jiVhcCPVLyHXK0nnBcQSMif11WnWFfP7PoR3Td2LERuoSxf7u_3heRjDOLiL44NBpWNoUh5zP7ePGEV6fxnLnMe453bu2f5Ae5IWtorx3XjPHy-d5mPt26fwo6GX7T7jv4EGzwSqbe_w0ln9DyrgoMDGtdNyTevUci5Bc4n_6W5XlEUbC8yQE3Qnc0u2vbT-rCs415lgoS",
];

const footerColumns = [
  {
    title: "Navigate",
    links: [
      { href: "/", label: "Discover" },
      { href: "/listings", label: "Collections" },
      { href: "/neighborhoods", label: "Neighborhoods" },
      { href: "/workspace", label: "Intelligence" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/", label: "About" },
      { href: "/workspace", label: "Our Standard" },
      { href: "/workspace", label: "Agents" },
      { href: "/auth/register", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/", label: "Privacy" },
      { href: "/", label: "Terms" },
      { href: "/", label: "Accessibility" },
      { href: "/auth/login", label: "Sign In" },
    ],
  },
];

const fallbackListingImages = fallbackListings.map((item) => item.image);
const fallbackCollectionImages = fallbackCollections.map((item) => item.image);

function toTitleCase(value: string): string {
  return value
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

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-US")}`;
  }
}

function formatListingMeta(property: HomePropertyRecord): string {
  const beds =
    typeof property.bedrooms === "number" && Number.isFinite(property.bedrooms)
      ? `${property.bedrooms} bed`
      : "N/A bed";
  const baths =
    typeof property.bathrooms === "number" && Number.isFinite(property.bathrooms)
      ? `${property.bathrooms} bath`
      : "N/A bath";
  const area =
    typeof property.areaSqft === "number" && Number.isFinite(property.areaSqft)
      ? `${property.areaSqft.toLocaleString("en-US")} sqft`
      : "Area on request";

  return `${beds} | ${baths} | ${area}`;
}

function pickMediaImage(
  media: Array<{ url?: string }> | undefined,
  index: number,
  fallbackImages: string[],
): string {
  const mediaImage = Array.isArray(media)
    ? media.find((item) => typeof item?.url === "string" && item.url.trim().length > 0)
    : null;

  if (mediaImage?.url) {
    return mediaImage.url.trim();
  }

  if (fallbackImages.length === 0) {
    return "";
  }

  return fallbackImages[index % fallbackImages.length];
}

async function loadHomeData(): Promise<{
  homeListings: HomeListingCard[];
  homeCollections: HomeCollectionCard[];
}> {
  try {
    await connectToDatabase();

    const properties = (await PropertyModel.find({ status: "active" })
      .sort({ verified: -1, freshnessScore: -1, createdAt: -1 })
      .select({
        title: 1,
        price: 1,
        currency: 1,
        bedrooms: 1,
        bathrooms: 1,
        areaSqft: 1,
        propertyType: 1,
        freshnessScore: 1,
        verified: 1,
        address: 1,
        media: { $slice: 1 },
      })
      .lean()) as HomePropertyRecord[];

    if (!Array.isArray(properties) || properties.length === 0) {
      return {
        homeListings: fallbackListings,
        homeCollections: fallbackCollections,
      };
    }

    const homeListings: HomeListingCard[] = properties.map((property, index) => {
      const neighborhood = property.address?.neighborhood?.trim() || "";
      const city = property.address?.city?.trim() || "";
      const location = [neighborhood, city].filter(Boolean).join(", ") || city || "Location on request";
      const freshness =
        typeof property.freshnessScore === "number" && Number.isFinite(property.freshnessScore)
          ? property.freshnessScore
          : 0;

      return {
        id: String(property._id),
        title: property.title?.trim() || `Curated Residence ${index + 1}`,
        location,
        price: formatCurrency(property.price, property.currency || "USD"),
        meta: formatListingMeta(property),
        badge: property.verified ? "Verified Property" : freshness >= 80 ? "Featured" : "Live Listing",
        badgeTone: property.verified ? "verified" : "featured",
        image: pickMediaImage(property.media, index, fallbackListingImages),
      };
    });

    const collectionMap = new Map<string, { count: number; image: string }>();

    properties.forEach((property, index) => {
      const typeLabel =
        typeof property.propertyType === "string" && property.propertyType.trim()
          ? toTitleCase(property.propertyType)
          : "Curated";

      const title = `${typeLabel} Collection`;
      const existing = collectionMap.get(title);

      if (existing) {
        existing.count += 1;
        if (!existing.image) {
          existing.image = pickMediaImage(property.media, index, fallbackCollectionImages);
        }
      } else {
        collectionMap.set(title, {
          count: 1,
          image: pickMediaImage(property.media, index, fallbackCollectionImages),
        });
      }
    });

    const homeCollections: HomeCollectionCard[] = Array.from(collectionMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .map(([title, value]) => ({
        title,
        count: `${value.count} ${value.count === 1 ? "Property" : "Properties"}`,
        image: value.image,
      }))
      .slice(0, 4);

    if (homeCollections.length < 4) {
      for (const fallback of fallbackCollections) {
        if (homeCollections.length >= 4) {
          break;
        }

        if (!homeCollections.some((item) => item.title === fallback.title)) {
          homeCollections.push(fallback);
        }
      }
    }

    return {
      homeListings,
      homeCollections,
    };
  } catch {
    return {
      homeListings: fallbackListings,
      homeCollections: fallbackCollections,
    };
  }
}

function IconLocation() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${styles.icon} ${styles.iconMuted}`}>
      <path
        d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.8" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconSliders() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${styles.icon} ${styles.iconMuted}`}>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="6" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="15" cy="12" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="11" cy="18" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${styles.icon} ${styles.iconLight}`}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconVerified() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${styles.iconLarge} ${styles.iconVerified}`}>
      <path
        d="M12 3.8 15 5l3.2-.3.7 3.1 2.1 2.3-2.1 2.3-.7 3.1L15 16.8 12 18l-3-1.2-3.2.3-.7-3.1L3 10.7l2.1-2.3.7-3.1L9 5l3-1.2Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="m8.3 11.8 2.1 2.1 5.3-5.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconInsights() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${styles.iconLarge} ${styles.iconInsights}`}>
      <path d="M5 17 11 11l3.2 3.2L19 9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 9h2v2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function HomePage() {
  const { homeListings, homeCollections } = await loadHomeData();
  const currentYear = new Date().getFullYear();

  return (
    <div className={styles.page}>
      <SiteHeader activePath="/" />

      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.heroImage} style={{ backgroundImage: `url('${heroMapImage}')` }} />
          <div className={styles.heroOverlay} />

          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}>Curated Luxury Inventory</p>
            <h1 className={styles.heroTitle}>
              Discover Homes That
              <span className={styles.heroTitleAccent}>Define Character.</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Signature residences, verified by local experts and curated for buyers who value design,
              context, and long-term investment quality.
            </p>

            <form action="/listings" method="GET" className={styles.searchPanel}>
              <div className={styles.searchGrid}>
                <label className={styles.searchField}>
                  <IconLocation />
                  <input
                    className={styles.searchInput}
                    name="q"
                    placeholder="Enter neighborhood or city..."
                    aria-label="Search by neighborhood or city"
                  />
                </label>

                <label className={styles.searchField}>
                  <IconSliders />
                  <select className={styles.searchSelect} name="propertyType" defaultValue="">
                    <option value="">Property Type</option>
                    <option value="modern-mansion">Modern Mansion</option>
                    <option value="estate">Estate</option>
                    <option value="brutalist-loft">Brutalist Loft</option>
                  </select>
                </label>

                <button type="submit" className={styles.searchButton}>
                  <IconSearch />
                  Search
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className={styles.listingSection}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.sectionEyebrow}>Real-Time Access</p>
              <h2 className={styles.sectionTitle}>New Listings</h2>
            </div>
            <Link href="/listings" className={styles.sectionLink}>
              View All Listings
            </Link>
          </div>

          <div className={styles.listingGrid}>
            {homeListings.map((listing) => {
              const badgeToneClass =
                listing.badgeTone === "verified" ? styles.badgeVerified : styles.badgeFeatured;

              return (
                <article key={listing.id} className={styles.listingCard}>
                  <Link href={`/listings/${listing.id}`} className={styles.listingImageWrap}>
                    <img alt={listing.title} className={styles.listingImage} src={listing.image} />
                    <span className={`${styles.listingBadge} ${badgeToneClass}`}>{listing.badge}</span>
                  </Link>

                  <div className={styles.listingDetails}>
                    <div className={styles.listingTop}>
                      <div>
                        <h3 className={styles.listingTitle}>{listing.title}</h3>
                        <p className={styles.listingLocation}>{listing.location}</p>
                      </div>
                      <div className={styles.listingPriceBlock}>
                        <p className={styles.listingPrice}>{listing.price}</p>
                        <p className={styles.listingMeta}>{listing.meta}</p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className={styles.storySection}>
          <article className={styles.verifiedCard}>
            <IconVerified />
            <h2 className={styles.verifiedHeading}>Every Listing, Verified by Experts.</h2>
            <p className={styles.verifiedCopy}>
              Our curators physically inspect every architectural detail to ensure the narrative
              matches the reality of your future home.
            </p>
            <Link href="/listings" className={styles.verifiedLink}>
              Explore Our Standards
            </Link>

            <div className={styles.insightChip}>
              <IconInsights />
              <p className={styles.insightText}>Weekly market intelligence included with every portfolio short-list.</p>
            </div>
          </article>

          <article className={styles.trustImageCard}>
            <img alt="Agent consultation" className={styles.trustImageVisual} src={trustImage} />
            <p className={styles.trustImageTag}>Concierge-led acquisition planning</p>
          </article>

          <article className={styles.conciergeCard}>
            <div className={styles.avatarRow}>
              {conciergeAvatars.map((avatar, index) => (
                <img
                  key={`${avatar}-${index}`}
                  alt={`Concierge agent ${index + 1}`}
                  className={styles.avatar}
                  src={avatar}
                />
              ))}
            </div>
            <h3 className={styles.conciergeTitle}>Elite Concierge</h3>
            <p className={styles.conciergeCopy}>
              Work with the top 1% of curators specialized in architectural preservation and luxury acquisition.
            </p>
            <Link href="/workspace" className={styles.conciergeLink}>
              Connect With An Agent
            </Link>
          </article>
        </section>

        <section className={styles.collectionSection}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.sectionEyebrow}>Curated Portfolios</p>
              <h2 className={styles.sectionTitle}>Featured Collections</h2>
            </div>
          </div>

          <div className={styles.collectionGrid}>
            {homeCollections.map((collection) => (
              <article key={collection.title} className={styles.collectionCard}>
                <img alt={collection.title} className={styles.collectionImage} src={collection.image} />
                <div className={styles.collectionOverlay} />
                <div className={styles.collectionText}>
                  <h4 className={styles.collectionTitle}>{collection.title}</h4>
                  <p className={styles.collectionCount}>{collection.count}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <div className={styles.footerBrandBlock}>
            <h3 className={styles.footerLogo}>Architectural Curator</h3>
            <p className={styles.footerCopy}>
              Redefining property discovery through architectural integrity, editorial curation, and data-backed guidance.
            </p>
            <div className={styles.socialRow}>
              {["FB", "IG", "LI"].map((channel) => (
                <span key={channel} className={styles.socialChip}>
                  {channel}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.footerColumns}>
            {footerColumns.map((column) => (
              <div key={column.title} className={styles.footerColumn}>
                <p className={styles.footerColumnTitle}>{column.title}</p>
                <ul className={styles.footerList}>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className={styles.footerLink}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p>Copyright {currentYear} Architectural Curator. All rights reserved.</p>
          <div className={styles.footerPolicyLinks}>
            <Link href="/" className={styles.footerPolicyLink}>
              Privacy Policy
            </Link>
            <Link href="/" className={styles.footerPolicyLink}>
              Terms of Service
            </Link>
            <Link href="/" className={styles.footerPolicyLink}>
              Accessibility
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
