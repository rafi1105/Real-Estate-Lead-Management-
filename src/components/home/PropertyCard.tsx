type ListingCardData = {
  id: string;
  title: string;
  city: string;
  neighborhood: string;
  price: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  areaSqft: number;
  purpose: "buy" | "rent";
  propertyType: string;
  verified: boolean;
  freshnessScore: number;
  imageGradient: string;
};

type PropertyCardProps = {
  listing: ListingCardData;
};

function formatCurrency(value: number, currency: string): string {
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

export function PropertyCard({ listing }: PropertyCardProps) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-[color:var(--border)] bg-white shadow-[0_18px_35px_rgba(16,42,67,0.08)] transition-transform duration-300 hover:-translate-y-1">
      <div
        className={`relative h-48 w-full ${listing.imageGradient}`}
        aria-hidden="true"
      >
        <div className="absolute left-5 top-5 flex gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--ink)]">
            {listing.purpose}
          </span>
          {listing.verified ? (
            <span className="rounded-full bg-[color:var(--green-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--green)]">
              Verified
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-5 px-5 pb-6 pt-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--muted)]">
            {listing.propertyType} in {listing.neighborhood}
          </p>
          <h3 className="font-heading text-xl text-[color:var(--heading)]">
            {listing.title}
          </h3>
          <p className="text-sm text-[color:var(--muted)]">{listing.city}</p>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[color:var(--sand)]/60 p-3 text-sm text-[color:var(--body)]">
          <p>{listing.bedrooms} bed</p>
          <p>{listing.bathrooms} bath</p>
          <p>{listing.areaSqft.toLocaleString("en-US")} sqft</p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="font-numeric text-lg font-semibold text-[color:var(--ink)]">
            {formatCurrency(listing.price, listing.currency)}
          </p>
          <p className="rounded-full bg-[color:var(--ink)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-white">
            Freshness {listing.freshnessScore}
          </p>
        </div>
      </div>
    </article>
  );
}

export type { ListingCardData };
