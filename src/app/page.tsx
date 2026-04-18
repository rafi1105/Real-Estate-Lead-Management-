import Link from "next/link";

const heroMapImage =
  "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1800";



const trustImage =
  "https://images.pexels.com/photos/6285108/pexels-photo-6285108.jpeg?auto=compress&cs=tinysrgb&w=1200";

const listings = [
  {
    id: "obsidian-pavilion",
    title: "The Obsidian Pavilion",
    location: "Beverly Crest, Los Angeles",
    price: "$12,450,000",
    meta: "4 bed | 5 bath | 6,200 sqft",
    badge: "Verified Property",
    badgeClass: "bg-[#9ff5c1] text-[#167249]",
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
    badgeClass: "bg-[#ffdbcd] text-[#360f00]",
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
    badgeClass: "bg-[#9ff5c1] text-[#167249]",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBg-Zyf5R0kVLrs2g05zb3PpA2Bbf36Z5ZrbikVrfCfDAp-NAVg2x92fk-nK6_-FQVKsv5mSREQxGh7rqzilI4oXV65oa_lz04pnH17BaCBdcF4FiO0QQ4l4K4P-PoGjcF9DXDB3Xq08LdmX6OuL6ckH1uH5tlpqMTzOVZjppqBxDBfn57ajBge5iKBm5kWPEhpPi0WHU0J7wd1DiIipRsmwJXaAJ_y_0kOuxA46GQ4IhfiarLb-VSFCfPpGoe-6Hli6mfR1rfBN61T",
  },
];

const collections = [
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

function IconLocation() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] text-[#74777e]">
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
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] text-[#74777e]">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="6" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="15" cy="12" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="11" cy="18" r="2" fill="white" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[18px] w-[18px] text-white">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconVerified() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[28px] w-[28px] text-[#0a6c44]">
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
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[28px] w-[28px] text-[#292016]">
      <path d="M5 17 11 11l3.2 3.2L19 9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 9h2v2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="bg-[#fdf9f3] text-[#1c1c18] font-body selection:bg-[#d1e4ff]">
      <header className="fixed top-0 z-50 w-full px-4 pt-3 md:px-6">
        <div className="mx-auto flex h-16 w-full  items-center justify-between rounded-[18px] border border-white/60 bg-white/22 px-5 shadow-[0_14px_38px_-14px_rgba(0,19,46,0.55)] ring-1 ring-[#a8bed8]/35 backdrop-blur-2xl md:h-18 md:px-7">
          <Link href="/" className="font-heading text-[32px] font-bold leading-[0.78] tracking-[-0.03em] text-[#00152a]">
            <span className="block">Architectural</span>
            <span className="block">Curator</span>
          </Link>

          <nav className="hidden items-center gap-8 font-heading text-sm font-semibold tracking-tight md:flex lg:gap-10">
            <Link href="/" className="rounded-full border border-white/75 bg-white/72 px-4 py-1.5 text-[#00152a] shadow-sm backdrop-blur-md">
              Discover
            </Link>
            <Link href="/listings" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Collections
            </Link>
            <Link href="/neighborhoods" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Neighborhoods
            </Link>
            <Link href="/workspace" className="rounded-full px-4 py-1.5 text-slate-600 transition-colors hover:bg-white/65 hover:text-[#00152a]">
              Intelligence
            </Link>
          </nav>

          <div className="flex items-center gap-3 md:gap-4">
            <Link
              href="/workspace"
              className="hidden rounded-full border border-white/70 bg-white/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#384257] backdrop-blur-md transition-colors hover:bg-white/80 hover:text-[#00152a] lg:inline"
            >
              Agent Portal
            </Link>
            <Link
              href="/auth/register"
              className="rounded-md border border-[#2f4f78]/60 bg-[#0e2a4e]/85 px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_22px_-10px_rgba(14,42,78,0.75)] backdrop-blur-md transition hover:bg-[#102a43] md:px-5"
            >
              List Property
            </Link>
          </div>
        </div>
      </header>

      <main className="">
        <section className="relative flex h-[82vh] min-h-[680px] w-full items-center justify-center overflow-hidden bg-[#f7f3ed] pt-24 md:pt-28">
          <div
            className="absolute inset-0 z-0 bg-cover bg-center opacity-58 grayscale"
            style={{ backgroundImage: `url('${heroMapImage}')` }}
          />
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_18%,rgba(255,255,255,0.24),transparent_55%),linear-gradient(180deg,rgba(247,249,252,0.45),rgba(247,249,252,0.58),rgba(247,249,252,0.82))]" />

          <div className="relative z-10 flex w-full max-w-[980px] flex-col items-center px-6 text-center">
            <h1 className="font-heading text-[54px] font-bold leading-[0.94] tracking-[-0.03em] text-black md:text-[78px]">
              Discover Homes That
              <span className="mt-1 block font-normal font-serif text-[1.02em] tracking-[-0.02em]">
                Define Character.
              </span>
            </h1>

            <form
              action="/listings"
              method="GET"
              className="mt-8 w-full max-w-[760px] rounded-[22px] border border-white/80 bg-white/35 p-2.5 shadow-[0_24px_56px_-16px_rgba(16,42,67,0.5)] ring-1 ring-[#a8bed8]/45 backdrop-blur-2xl"
            >
              <div className="grid gap-2 md:grid-cols-[1fr_168px_148px] md:items-center">
                <div className="flex items-center gap-2 rounded-xl border border-white/70 bg-white/86 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
                  <IconLocation />
                  <input
                    className="w-full border-none bg-transparent text-sm text-[#00152a] placeholder:text-[#74777e]/70 focus:outline-none"
                    name="q"
                    placeholder="Enter neighborhood or city..."
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-white/70 bg-white/86 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
                  <IconSliders />
                  <select
                    className="w-full border-none bg-transparent text-sm font-semibold text-[#3a4a63] focus:outline-none"
                    name="propertyType"
                    defaultValue=""
                  >
                    <option value="">Property Type</option>
                    <option value="modern-mansion">Modern Mansion</option>
                    <option value="estate">Estate</option>
                    <option value="brutalist-loft">Brutalist Loft</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#1b3f6e]/65 bg-[#0d2950]/92 px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(13,41,80,0.9)] transition hover:bg-[#102a43]"
                >
                  <IconSearch />
                  Search
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="bg-[#f7f3ed] px-5 pb-20 pt-7 md:px-8 md:pb-24">
          <div className="mx-auto max-w-screen-2xl">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <article className="min-h-[380px] rounded-xl border border-white/70 bg-white/62 p-8 shadow-[0_14px_36px_-18px_rgba(10,28,53,0.5)] backdrop-blur-xl md:col-span-4">
                <div className="mb-5">
                  <IconVerified />
                </div>
                <h2 className="font-heading text-[48px] font-bold leading-[0.9] tracking-[-0.03em] text-[#070b16] md:text-[58px]">
                  Every Listing,
                  <br />
                  Verified by Experts.
                </h2>
                <p className="mt-5 max-w-[420px] text-[22px] leading-[1.35] text-black/45 md:text-[25px]">
                  Our curators physically inspect every architectural detail to ensure the narrative
                  matches the reality of your future home.
                </p>
                <Link
                  href="/listings"
                  className="mt-7 inline-flex rounded-sm bg-[#0c7a44] px-7 py-3 text-sm font-bold text-white transition hover:brightness-95"
                >
                  Explore Our Standards
                </Link>
              </article>

              <article className="relative min-h-[380px] overflow-hidden rounded-xl border border-white/65 shadow-[0_12px_32px_-16px_rgba(10,28,53,0.45)] md:col-span-4">
                <img alt="Agent consultation" className="h-full w-full object-cover" src={trustImage} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/18 to-transparent" />
              </article>

              <article className="flex min-h-[380px] flex-col justify-center rounded-xl border border-[#7fa2cb]/45 bg-[#0f2f57]/78 px-7 py-8 text-center shadow-[0_18px_34px_-18px_rgba(5,17,34,0.85)] backdrop-blur-xl md:col-span-4">
                <div className="mx-auto mb-7 flex items-center justify-center gap-1 rounded-md border border-[#385b83]/80 bg-[#0b213d]/78 px-2 py-2 backdrop-blur-md">
                  <img
                    alt="Agent one"
                    className="h-8 w-8 rounded object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuD98IJwkjr0MV2BCB1GnDyMIKrHumdo5a1Jk6J7ypSI1B4oActugruZNZZdff3hHo370vFHsFTw1zfJjAYZTJbHTDLjnScD69wECGXf6ZZh3xvEfWlocSWu1NE4sL0tLWmfxHqChglvVV2nnFFZvuyJS4vmg99D8UTmSxngp6C1grE5_LDGOImzPq-Hy_nUqZyVGNveRoN44U9BRaUT6IrZluCYlnbMBmWdtU_nYQGIAeA302gRbgpUWHw2p3mkesBA1MWb8-uMBlhX"
                  />
                  <img
                    alt="Agent two"
                    className="h-8 w-8 rounded object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCekoIOdYM2YeVaCBCSiXtUH_8Xikuna-ID53E40iVfxxQps45vBCUnekykJ6MAcoKJwZWVAJWIYB_C3fufc_G8A10sdfo3xYW1bd8ebVDe0s1sw3rx86TsjZQ51oZ853Met1S1wAaU24JdWkOlp2SKpZOWPirm8lP-ScXz6fI8d6yPrG_GK_ddEdFcLwEeHsDxJxQAY5LGowZzJsiPKTcczs-dPJL3mYXxGXVemX9nT-gTngy6BYZTte3R23LWu-prY1YqYQPOrH0y"
                  />
                  <img
                    alt="Agent three"
                    className="h-8 w-8 rounded object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAX_07HBCVY7qMORSnM_Wh9kgJib0_a3y_jr4P_ZIWdJ6juUwIBlD9MZq9cy6amOUvqc-jiVhcCPVLyHXK0nnBcQSMif11WnWFfP7PoR3Td2LERuoSxf7u_3heRjDOLiL44NBpWNoUh5zP7ePGEV6fxnLnMe453bu2f5Ae5IWtorx3XjPHy-d5mPt26fwo6GX7T7jv4EGzwSqbe_w0ln9DyrgoMDGtdNyTevUci5Bc4n_6W5XlEUbC8yQE3Qnc0u2vbT-rCs415lgoS"
                  />
                </div>
                <h3 className="font-heading text-[40px] font-bold leading-[1] tracking-tight text-white">Elite Concierge</h3>
                <p className="mx-auto mt-5 max-w-[300px] text-[14px] leading-relaxed text-[#87a0bf]">
                  Work with the top 1% of curators specialized in architectural preservation and luxury acquisition.
                </p>
                <Link
                  href="/workspace"
                  className="mt-7 text-[11px] font-bold uppercase tracking-[0.18em] text-[#93d5b4] transition hover:text-[#bbf0d0]"
                >
                  Connect With An Agent
                </Link>
              </article>

              <article className="rounded-xl border border-[#d7c79e]/80 bg-[#f7f3ed]/70 px-7 py-8 shadow-[0_12px_30px_-18px_rgba(88,72,47,0.55)] backdrop-blur-lg md:col-span-4 md:mt-1">
                <IconInsights />
                <h3 className="mt-4 font-heading text-[38px] font-bold tracking-tight text-[#292016]">Intelligence</h3>
                <p className="mt-2 text-[16px] text-[#6a5c4a]">Weekly analysis on architectural market trends.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="bg-[#fdf9f3] px-8 py-20">
          <div className="mx-auto max-w-screen-2xl">
            <div className="mb-12 flex items-end justify-between">
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#e16f38]">
                  Real-Time Access
                </p>
                <h2 className="font-heading text-4xl font-bold tracking-tight text-[#00152a]">New Listings</h2>
              </div>
              <Link
                href="/listings"
                className="border-b-2 border-[#00152a] pb-1 text-sm font-bold text-[#00152a] transition-opacity hover:opacity-70"
              >
                View All Listings
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
              {listings.map((listing) => (
                <article key={listing.id} className="group cursor-pointer">
                  <Link
                    href={`/listings/${listing.id}`}
                    className="relative mb-6 block aspect-[4/5] overflow-hidden rounded-xl bg-[#ebe8e2]"
                  >
                    <img
                      alt={listing.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      src={listing.image}
                    />
                    <div
                      className={`absolute left-4 top-4 rounded px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${listing.badgeClass}`}
                    >
                      {listing.badge}
                    </div>
                  </Link>

                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-heading text-xl font-bold text-[#00152a]">{listing.title}</h3>
                      <p className="text-sm text-[#43474d]">{listing.location}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-numeric text-lg font-semibold tracking-tight text-[#00152a]">{listing.price}</p>
                      <p className="font-numeric text-[10px] uppercase tracking-[0.16em] text-[#74777e]">
                        {listing.meta}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#fdf9f3] px-8 py-24">
          <div className="mx-auto max-w-screen-2xl">
            <div className="mb-16 text-center">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-[#74777e]">Curated Portfolios</p>
              <h2 className="font-heading text-4xl font-bold tracking-tight text-[#00152a] md:text-6xl">
                Featured Collections
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {collections.map((collection) => (
                <article key={collection.title} className="group relative h-[400px] cursor-pointer overflow-hidden rounded-xl">
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#00152a]/80 via-transparent to-transparent" />
                  <img
                    alt={collection.title}
                    className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    src={collection.image}
                  />
                  <div className="absolute bottom-8 left-8 z-20">
                    <h4 className="font-heading text-2xl font-bold text-white">{collection.title}</h4>
                    <p className="text-sm text-white/70">{collection.count}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full bg-[#f7f3ed] px-8 py-20 text-[#00152a]">
        <div className="mx-auto max-w-7xl border-b border-[#c3c6ce]/30 pb-16">
          <div className="flex flex-col items-start justify-between gap-12 md:flex-row">
            <div className="max-w-sm">
              <p className="mb-6 font-heading text-2xl font-bold tracking-tight">Architectural Curator</p>
              <p className="mb-8 leading-relaxed text-slate-500">
                Redefining the real estate experience through architectural integrity and editorial curation.
              </p>
              <div className="flex gap-4">
                {["FB", "IG", "LI"].map((channel) => (
                  <span
                    key={channel}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#c3c6ce] text-xs text-[#00152a] transition-all hover:bg-[#00152a] hover:text-white"
                  >
                    {channel}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-16">
              <div>
                <h5 className="mb-6 text-xs font-bold uppercase tracking-[0.18em]">Navigate</h5>
                <ul className="space-y-4 text-sm uppercase tracking-[0.16em] text-slate-500">
                  <li>
                    <Link href="/" className="transition-colors hover:text-[#00152a]">
                      Discover
                    </Link>
                  </li>
                  <li>
                    <Link href="/listings" className="transition-colors hover:text-[#00152a]">
                      Collections
                    </Link>
                  </li>
                  <li>
                    <Link href="/neighborhoods" className="transition-colors hover:text-[#00152a]">
                      Neighborhoods
                    </Link>
                  </li>
                  <li>
                    <Link href="/workspace" className="transition-colors hover:text-[#00152a]">
                      Intelligence
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h5 className="mb-6 text-xs font-bold uppercase tracking-[0.18em]">Company</h5>
                <ul className="space-y-4 text-sm uppercase tracking-[0.16em] text-slate-500">
                  <li>
                    <Link href="/" className="transition-colors hover:text-[#00152a]">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link href="/workspace" className="transition-colors hover:text-[#00152a]">
                      Our Standard
                    </Link>
                  </li>
                  <li>
                    <Link href="/workspace" className="transition-colors hover:text-[#00152a]">
                      Agents
                    </Link>
                  </li>
                  <li>
                    <Link href="/auth/register" className="transition-colors hover:text-[#00152a]">
                      Contact
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">
          <p className="text-sm uppercase tracking-[0.14em] text-slate-500">
            Copyright 2024 Architectural Curator. All rights reserved.
          </p>
          <div className="flex gap-8 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
            <Link href="/" className="transition-colors hover:text-[#00152a]">
              Privacy Policy
            </Link>
            <Link href="/" className="transition-colors hover:text-[#00152a]">
              Terms of Service
            </Link>
            <Link href="/" className="transition-colors hover:text-[#00152a]">
              Accessibility
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
