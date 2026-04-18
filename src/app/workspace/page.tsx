"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ApiError, apiRequest } from "@/lib/client/api";

type IconName =
  | "domain"
  | "query_stats"
  | "insert_chart"
  | "assignment"
  | "explore"
  | "settings"
  | "contact_support"
  | "search"
  | "notifications"
  | "trending_down"
  | "arrow_forward"
  | "chevron_right"
  | "event_available"
  | "bolt"
  | "call"
  | "description"
  | "calendar_month";

type WorkspaceTab =
  | "portfolio"
  | "pipeline"
  | "analytics"
  | "tasks"
  | "insights"
  | "settings"
  | "support";

type SidebarTab = {
  tab: WorkspaceTab;
  label: string;
  icon: IconName;
};

type PipelineCard = {
  id: string;
  name: string;
  property: string;
  tag: string;
  tagClass: string;
  when: string;
  borderClass: string;
};

type PipelineColumn = {
  title: string;
  count: number;
  cards: PipelineCard[];
};

type TaskItem = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeClass: string;
  icon: IconName;
  iconClass: string;
  leadId?: string;
  sourceType?: "lead" | "notification" | "message" | "system";
  sourceId?: string;
};

type TourItem = {
  id: string;
  month: string;
  day: string;
  title: string;
  client: string;
  time: string;
  sourceTourId?: string;
  leadId?: string;
  propertyId?: string;
};

type AlertItem = {
  id: string;
  type: string;
  badge: string;
  badgeClass: string;
  title: string;
  priceLine: string;
  note: string;
  sourceType?: "notification" | "offer" | "system";
  sourceId?: string;
};

type PortfolioItem = {
  id: string;
  title: string;
  location: string;
  value: string;
  stage: string;
  stageClass: string;
  owner: string;
  propertyId?: string;
  backendId?: string;
};

type ListingAction = "publish" | "tour" | "report";

type InsightItem = {
  id: string;
  title: string;
  summary: string;
  impact: string;
  action: string;
};

type SupportTicket = {
  id: string;
  title: string;
  status: string;
  statusClass: string;
  priority: string;
  updated: string;
  sourceType?: "notification" | "message" | "system";
  sourceId?: string;
};

type DashboardApiResponse = {
  data?: {
    kpis?: {
      totalLeads?: number;
      toursScheduled?: number;
      offersInPipeline?: number;
      avgResponseSlaMinutes?: number;
    };
    stageCounts?: Record<string, number>;
    upcomingFollowUps?: Array<{
      id: string;
      fullName: string;
      stage: string;
      interestType: string;
      nextFollowUpAt?: string;
    }>;
  };
};

type LookupProperty = {
  id: string;
  title: string;
  city: string;
  purpose: string;
  propertyType: string;
  price: number;
  currency: string;
  ownerId: string;
  agentId: string;
};

type LookupLead = {
  id: string;
  fullName: string;
  email: string;
  stage: string;
  interestType: string;
  propertyId: string;
  assignedAgentId: string;
};

type LookupOffer = {
  id: string;
  status: string;
  propertyId: string;
  offeredPrice: number;
  buyerId: string;
  sellerId: string;
};

type LookupTour = {
  id: string;
  status: string;
  leadId: string;
  propertyId: string;
  confirmedSlot?: string;
};

type LookupAgent = {
  id: string;
  email: string;
};

type LookupsApiResponse = {
  data?: {
    properties?: LookupProperty[];
    leads?: LookupLead[];
    agents?: LookupAgent[];
    offers?: LookupOffer[];
    tours?: LookupTour[];
  };
};

type StaffListingSummary = {
  id: string;
  listingStatus: string;
  property?: {
    id: string;
    title: string;
    city: string;
    price: number;
    currency: string;
  } | null;
};

type StaffListingsApiResponse = {
  data?: StaffListingSummary[];
};

type NotificationsApiResponse = {
  data?: Array<{
    id: string;
    title: string;
    channel: string;
    read: boolean;
    createdAt?: string;
  }>;
  meta?: {
    unreadCount?: number;
  };
};

type MessagesApiResponse = {
  data?: Array<{
    id: string;
    conversationId: string;
    senderId?: string;
    receiverId?: string;
    body: string;
    type: string;
    sentAt?: string;
    readAt?: string;
  }>;
  meta?: {
    unreadCount?: number;
  };
};

type TransactionsApiResponse = {
  data?: Array<{
    id: string;
    agreementStatus: string;
    finalAmount?: number;
    currency?: string;
    property?: {
      title?: string;
      city?: string;
    } | null;
  }>;
};

type ProfileApiResponse = {
  data?: {
    id?: string;
    email?: string;
    fullName?: string;
    avatar?: string;
    role?: string;
  };
};

function AppIcon({
  name,
  className = "h-5 w-5",
  filled = false,
}: {
  name: IconName;
  className?: string;
  filled?: boolean;
}) {
  switch (name) {
    case "domain":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M3 20h18M4 8h16M5 20V8m4 12V8m4 12V8m4 12V8M12 4l8 4H4l8-4Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "query_stats":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M4 19h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="m6 15 3-3 3 2 5-5"
            stroke="currentColor"
            strokeWidth={filled ? "2.2" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="6" cy="15" r="1.2" fill="currentColor" />
          <circle cx="9" cy="12" r="1.2" fill="currentColor" />
          <circle cx="12" cy="14" r="1.2" fill="currentColor" />
          <circle cx="17" cy="9" r="1.2" fill="currentColor" />
        </svg>
      );
    case "insert_chart":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M3 20h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 20v-8M12 20V7M18 20v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "assignment":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 4h6v3H9z" fill="currentColor" fillOpacity="0.2" />
          <path d="M8.5 11h7M8.5 15h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "explore":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="m10 10 5-2-2 5-5 2 2-5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "contact_support":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M12 19c4.4 0 8-2.9 8-6.5S16.4 6 12 6s-8 2.9-8 6.5c0 1.6.7 3.1 1.9 4.3L5 20l3.1-1.6c1.1.4 2.5.6 3.9.6Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.8 11.2a2.2 2.2 0 1 1 4.2.9c-.4.7-1.2 1-1.6 1.6-.2.2-.3.5-.3.9"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="16" r="0.9" fill="currentColor" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "notifications":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M6 15v-4a6 6 0 1 1 12 0v4l1.5 2h-15L6 15Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M10 18a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "trending_down":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="m4 7 6 6 4-4 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 19h2v-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "arrow_forward":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M4 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m14 6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "chevron_right":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "event_available":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3 9h18M8 3v4M16 3v4M9 15l2 2 4-4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "bolt":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M13 2 5 13h5l-1 9 8-11h-5l1-9Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "call":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M7 5h3l1 4-2 2a14 14 0 0 0 4 4l2-2 4 1v3a2 2 0 0 1-2 2A13 13 0 0 1 5 7a2 2 0 0 1 2-2Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "description":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M7 3h8l4 4v14H7V3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15 3v4h4M9 12h8M9 16h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "calendar_month":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9" cy="13" r="1" fill="currentColor" />
          <circle cx="13" cy="13" r="1" fill="currentColor" />
          <circle cx="17" cy="13" r="1" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

const tabTitles: Record<WorkspaceTab, string> = {
  portfolio: "Portfolio Center",
  pipeline: "Workspace Overview",
  analytics: "Analytics Center",
  tasks: "Task Center",
  insights: "Market Insights",
  settings: "Workspace Settings",
  support: "Support Desk",
};

const tabDescriptions: Record<WorkspaceTab, string> = {
  portfolio: "Manage every listing, status, and owner assignment from one place.",
  pipeline: "Track leads, tours, and offers with operational clarity.",
  analytics: "Monitor conversion and pipeline health with real-time indicators.",
  tasks: "Prioritize team actions and close pending activities faster.",
  insights: "Review market signals and act on curated intelligence.",
  settings: "Configure automation, routing defaults, and notification behavior.",
  support: "Handle platform support requests and follow up with stakeholders.",
};

const searchPlaceholders: Record<WorkspaceTab, string> = {
  portfolio: "Search listings or owner...",
  pipeline: "Search leads or properties...",
  analytics: "Search metric or segment...",
  tasks: "Search tasks or clients...",
  insights: "Search market insight...",
  settings: "Search setting or option...",
  support: "Search ticket or issue...",
};

const sidebarPrimaryTabs: SidebarTab[] = [
  { tab: "portfolio", label: "Portfolio", icon: "domain" },
  { tab: "pipeline", label: "CRM Pipeline", icon: "query_stats" },
  { tab: "analytics", label: "Analytics", icon: "insert_chart" },
  { tab: "tasks", label: "Task Center", icon: "assignment" },
  { tab: "insights", label: "Market Insights", icon: "explore" },
];

const sidebarSecondaryTabs: SidebarTab[] = [
  { tab: "settings", label: "Settings", icon: "settings" },
  { tab: "support", label: "Support", icon: "contact_support" },
];

const kpis = [
  {
    label: "Total Leads",
    value: "1,284",
    extra: "+12%",
    extraClass: "bg-[#9ff5c1]/30 text-[#167249]",
  },
  {
    label: "Response SLA",
    value: "4.2m",
    extra: "trending_down",
    extraClass: "text-[#0a6c44]",
    icon: true,
  },
  {
    label: "Tours Scheduled",
    value: "42",
    extra: "This Week",
    extraClass: "text-slate-400",
  },
  {
    label: "Active Pipeline",
    value: "$18.4M",
    extra: "Hot",
    extraClass: "bg-[#ffdbcd] text-[#7d2d00]",
  },
];

const pipelineColumns: PipelineColumn[] = [
  {
    title: "New",
    count: 8,
    cards: [
      {
        id: "lead-elena",
        name: "Elena Ricci",
        property: "Modern Loft Penthouse",
        tag: "Inquiry",
        tagClass: "bg-[#9ff5c1]/60 text-[#167249]",
        when: "2h ago",
        borderClass: "border-[#00152a]",
      },
      {
        id: "lead-marco",
        name: "Marco Thorne",
        property: "Mid-Century Estate",
        tag: "Priority",
        tagClass: "bg-[#ffdbcd] text-[#360f00]",
        when: "5h ago",
        borderClass: "border-slate-300",
      },
    ],
  },
  {
    title: "Contacted",
    count: 12,
    cards: [
      {
        id: "lead-david",
        name: "David Chen",
        property: "Glass House Annex",
        tag: "Call Back",
        tagClass: "bg-[#f1ede7] text-[#43474d]",
        when: "1d ago",
        borderClass: "border-slate-300",
      },
    ],
  },
  {
    title: "Tour Planned",
    count: 5,
    cards: [
      {
        id: "lead-sarah",
        name: "Sarah Jenkins",
        property: "The Brutalist Cube",
        tag: "Scheduled",
        tagClass: "bg-[#ffdbcd] text-[#360f00]",
        when: "Tomorrow",
        borderClass: "border-[#e16f38]",
      },
    ],
  },
  {
    title: "Offer",
    count: 2,
    cards: [
      {
        id: "lead-robert",
        name: "Robert Vance",
        property: "Lakeside Pavilion",
        tag: "Pending Approval",
        tagClass: "bg-[#9ff5c1]/60 text-[#167249]",
        when: "$3.2M",
        borderClass: "border-[#0a6c44]",
      },
    ],
  },
];

const tasks: TaskItem[] = [
  {
    id: "task-ricci",
    title: "Follow up with Elena Ricci",
    subtitle: "Regarding the Loft financing documents",
    badge: "High Priority",
    badgeClass: "bg-[#ffdad6]/40 text-[#ba1a1a]",
    icon: "call",
    iconClass: "bg-[#ffdbcd] text-[#360f00]",
  },
  {
    id: "task-disclosure",
    title: "Prepare Disclosure Package",
    subtitle: "For 4280 Hillside Drive listing",
    badge: "Due Today",
    badgeClass: "bg-[#f1ede7] text-[#74777e]",
    icon: "description",
    iconClass: "bg-[#d1e4ff] text-[#00152a]",
  },
  {
    id: "task-tour",
    title: "Confirm Tour availability",
    subtitle: "Check with sellers of the Beach Front Manor",
    badge: "Tomorrow",
    badgeClass: "bg-[#f1ede7] text-[#74777e]",
    icon: "calendar_month",
    iconClass: "bg-[#9ff5c1]/50 text-[#167249]",
  },
];

const tours: TourItem[] = [
  {
    id: "tour-villa",
    month: "Oct",
    day: "24",
    title: "Modernist Glass Villa",
    client: "Client: Sarah Jenkins",
    time: "10:00 AM - 11:30 AM",
  },
  {
    id: "tour-skyloft",
    month: "Oct",
    day: "24",
    title: "Downtown Skyloft",
    client: "Client: Michael Roe",
    time: "2:00 PM - 3:00 PM",
  },
];

const alerts: AlertItem[] = [
  {
    id: "alert-oak",
    type: "New Listing",
    badge: "MATCH",
    badgeClass: "bg-[#0a6c44]",
    title: "Oak Valley Estate",
    priceLine: "Price: $2.4M - 4 Beds - 3.5 Baths",
    note: "Ideal for the Henderson family search profile",
  },
  {
    id: "alert-seaside",
    type: "Price Drop",
    badge: "-5%",
    badgeClass: "bg-[#e16f38]",
    title: "Seaside Retreat",
    priceLine: "Now: $1.85M - Was: $1.95M",
    note: "Matches David Chen's budget threshold",
  },
];

const portfolioListings: PortfolioItem[] = [
  {
    id: "listing-obsidian",
    title: "The Obsidian Pavilion",
    location: "Beverly Crest, Los Angeles",
    value: "$12.45M",
    stage: "Published",
    stageClass: "bg-[#9ff5c1]/40 text-[#167249]",
    owner: "Julian Voss",
  },
  {
    id: "listing-canyon",
    title: "Canyon Monolith",
    location: "Silver Lake, California",
    value: "$4.20M",
    stage: "Featured",
    stageClass: "bg-[#ffdbcd] text-[#360f00]",
    owner: "Julian Voss",
  },
  {
    id: "listing-glasshouse",
    title: "Glass House Estate",
    location: "Trousdale Estates, California",
    value: "$8.90M",
    stage: "Moderation",
    stageClass: "bg-[#d1e4ff] text-[#00152a]",
    owner: "Julian Voss",
  },
];

const analyticsBreakdown = [
  { id: "metric-l2t", label: "Lead to Tour", value: 68, trend: "+6.2%" },
  { id: "metric-t2o", label: "Tour to Offer", value: 42, trend: "+3.8%" },
  { id: "metric-o2c", label: "Offer to Close", value: 31, trend: "+2.1%" },
  { id: "metric-response", label: "SLA Compliance", value: 91, trend: "+4.5%" },
];

const marketInsights: InsightItem[] = [
  {
    id: "insight-1",
    title: "Seller leverage remains high",
    summary: "Inventory is down 4.2% with sustained demand in the premium segment.",
    impact: "High",
    action: "Increase target listing premium by 1.5% for waterfront inventory.",
  },
  {
    id: "insight-2",
    title: "Tours peak in evening slots",
    summary: "Evening tours convert 18% better than midday tours this month.",
    impact: "Medium",
    action: "Prioritize 5:00 PM - 7:30 PM slots in suggested scheduling windows.",
  },
  {
    id: "insight-3",
    title: "Price sensitivity rising below $5M",
    summary: "Negotiation intensity increased for listings in the $3M - $5M band.",
    impact: "Medium",
    action: "Run staged price-drop automation for stale listings after day 21.",
  },
];

const supportTickets: SupportTicket[] = [
  {
    id: "SUP-231",
    title: "CRM sync delay for imported leads",
    status: "Open",
    statusClass: "bg-[#ffdad6]/40 text-[#ba1a1a]",
    priority: "High",
    updated: "15m ago",
  },
  {
    id: "SUP-229",
    title: "Tour calendar conflict warning not visible",
    status: "In Progress",
    statusClass: "bg-[#d1e4ff] text-[#00152a]",
    priority: "Medium",
    updated: "2h ago",
  },
  {
    id: "SUP-227",
    title: "Offer export template formatting issue",
    status: "Resolved",
    statusClass: "bg-[#9ff5c1]/40 text-[#167249]",
    priority: "Low",
    updated: "Yesterday",
  },
];

const defaultProfile = {
  name: "Julian Voss",
  roleLabel: "Elite Curator",
  avatar:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBet-DfbLnlGZURBpAVNr7Y3-Acn5ULVSoB66eSTz8JaVLz00eYw1zqj593o0pSdQEwE79tRYWYzJPzJNWYkzlB8YC5SQXnGeNYYQBXdwbbikPQ3l_ZB1FaUwIp1zFCTBRWtCeKsDI55QKZIpvt7eEzPJYVEIJkZJOGyuF0l19TwIAoo1MtszVaKMkLmXwFxx3JQHGRo_qCUfaxOPIBUv5rLKnqr2mZoFztcQjcTzj5nsIAFvAPJd3XLKPMEXTYKPdOwFpXgIIBS4CG",
};

const stageDisplayName: Record<string, string> = {
  new: "Inquiry",
  contacted: "Contacted",
  qualified: "Qualified",
  tourPlanned: "Tour Planned",
  offerSent: "Offer Sent",
  negotiation: "Negotiation",
  closedWon: "Closed Won",
  closedLost: "Closed Lost",
};

const stageTagStyles: Record<string, string> = {
  new: "bg-[#9ff5c1]/60 text-[#167249]",
  contacted: "bg-[#d1e4ff] text-[#00152a]",
  qualified: "bg-[#f1ede7] text-[#43474d]",
  tourPlanned: "bg-[#ffdbcd] text-[#360f00]",
  offerSent: "bg-[#ccefd9] text-[#0a6c44]",
  negotiation: "bg-[#ffe2cf] text-[#7d2d00]",
  closedWon: "bg-[#9ff5c1]/60 text-[#167249]",
  closedLost: "bg-[#ffdad6]/50 text-[#ba1a1a]",
};

const stageBorderStyles: Record<string, string> = {
  new: "border-[#00152a]",
  contacted: "border-[#2d4d74]",
  qualified: "border-[#7f8ea1]",
  tourPlanned: "border-[#e16f38]",
  offerSent: "border-[#0a6c44]",
  negotiation: "border-[#ba4f20]",
  closedWon: "border-[#0a6c44]",
  closedLost: "border-[#ba1a1a]",
};

function toTitleCase(value: string): string {
  if (!value) {
    return "Unknown";
  }

  const words = value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean);

  return words
    .map((word) => `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}`)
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
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
}

function formatRelativeTime(value?: string | Date): string {
  if (!value) {
    return "Just now";
  }

  const target = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(target.getTime())) {
    return "Just now";
  }

  const diffMs = target.getTime() - Date.now();
  const absMinutes = Math.max(1, Math.round(Math.abs(diffMs) / 60000));

  if (absMinutes < 60) {
    return diffMs >= 0 ? `in ${absMinutes}m` : `${absMinutes}m ago`;
  }

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) {
    return diffMs >= 0 ? `in ${absHours}h` : `${absHours}h ago`;
  }

  const absDays = Math.round(absHours / 24);
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`;
}

function getTourDateParts(confirmedSlot?: string): { month: string; day: string; time: string } {
  if (!confirmedSlot) {
    return {
      month: "TBD",
      day: "--",
      time: "Pending confirmation",
    };
  }

  const date = new Date(confirmedSlot);
  if (Number.isNaN(date.getTime())) {
    return {
      month: "TBD",
      day: "--",
      time: "Pending confirmation",
    };
  }

  return {
    month: date.toLocaleDateString("en-US", { month: "short" }),
    day: date.toLocaleDateString("en-US", { day: "2-digit" }),
    time: `${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
  };
}

function roleToLabel(role?: string): string {
  if (!role) {
    return defaultProfile.roleLabel;
  }

  const map: Record<string, string> = {
    agent: "Elite Curator",
    brokerAdmin: "Broker Admin",
    superAdmin: "Platform Admin",
    customer: "Client",
  };

  return map[role] || toTitleCase(role);
}

function getTicketStatusClass(status: string): string {
  if (status === "Open") {
    return "bg-[#ffdad6]/40 text-[#ba1a1a]";
  }

  if (status === "In Progress") {
    return "bg-[#d1e4ff] text-[#00152a]";
  }

  return "bg-[#9ff5c1]/40 text-[#167249]";
}

function safePercent(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((numerator / denominator) * 100)));
}

function getNextTourSlots(): string[] {
  const first = new Date();
  first.setDate(first.getDate() + 1);
  first.setHours(10, 0, 0, 0);

  const second = new Date(first);
  second.setHours(16, 0, 0, 0);

  return [first.toISOString(), second.toISOString()];
}

function downloadJsonFile(payload: unknown, fileName: string): void {
  const text = JSON.stringify(payload, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();

  URL.revokeObjectURL(url);
}

function isWorkspaceTab(value: string | null): value is WorkspaceTab {
  return (
    value === "portfolio" ||
    value === "pipeline" ||
    value === "analytics" ||
    value === "tasks" ||
    value === "insights" ||
    value === "settings" ||
    value === "support"
  );
}

export default function WorkspacePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeTab: WorkspaceTab = isWorkspaceTab(searchParams.get("tab"))
    ? (searchParams.get("tab") as WorkspaceTab)
    : "pipeline";

  const [searchTerm, setSearchTerm] = useState("");
  const [actionMessage, setActionMessage] = useState("Workspace ready");
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [profileName, setProfileName] = useState(defaultProfile.name);
  const [profileRoleLabel, setProfileRoleLabel] = useState(defaultProfile.roleLabel);
  const [profileAvatar, setProfileAvatar] = useState(defaultProfile.avatar);
  const [profileUserId, setProfileUserId] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileRole, setProfileRole] = useState<string | undefined>(undefined);

  const [kpiItems, setKpiItems] = useState(kpis);
  const [pipelineItems, setPipelineItems] = useState(pipelineColumns);
  const [taskItems, setTaskItems] = useState(tasks);
  const [tourItems, setTourItems] = useState(tours);
  const [alertItems, setAlertItems] = useState(alerts);
  const [portfolioItems, setPortfolioItems] = useState(portfolioListings);
  const [analyticsItems, setAnalyticsItems] = useState(analyticsBreakdown);
  const [insightItems, setInsightItems] = useState(marketInsights);
  const [ticketItems, setTicketItems] = useState(supportTickets);
  const [lookupProperties, setLookupProperties] = useState<LookupProperty[]>([]);
  const [lookupLeads, setLookupLeads] = useState<LookupLead[]>([]);
  const [lookupAgents, setLookupAgents] = useState<LookupAgent[]>([]);
  const [messageRecipientIds, setMessageRecipientIds] = useState<string[]>([]);
  const [listingActionInFlight, setListingActionInFlight] = useState<ListingAction | null>(null);
  const [workspaceActionInFlight, setWorkspaceActionInFlight] = useState<string | null>(null);

  const [selectedMetric, setSelectedMetric] = useState(kpis[0].label);
  const [selectedLead, setSelectedLead] = useState(pipelineColumns[0].cards[0].name);
  const [selectedTask, setSelectedTask] = useState(tasks[0].title);
  const [selectedListing, setSelectedListing] = useState(portfolioListings[0].title);
  const [selectedInsight, setSelectedInsight] = useState(marketInsights[0].title);
  const [selectedTicket, setSelectedTicket] = useState(supportTickets[0].id);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [autoAssign, setAutoAssign] = useState(true);

  const selectedTicketItem = useMemo(
    () => ticketItems.find((ticket) => ticket.id === selectedTicket),
    [ticketItems, selectedTicket],
  );

  const selectedPortfolioItem = useMemo(
    () => portfolioItems.find((listing) => listing.title === selectedListing),
    [portfolioItems, selectedListing],
  );

  const teamRecipientIds = useMemo(() => {
    const ids = new Set<string>();

    for (const agent of lookupAgents) {
      if (agent.id && agent.id !== profileUserId) {
        ids.add(agent.id);
      }
    }

    for (const participantId of messageRecipientIds) {
      if (participantId && participantId !== profileUserId) {
        ids.add(participantId);
      }
    }

    return Array.from(ids);
  }, [lookupAgents, messageRecipientIds, profileUserId]);

  const loadWorkspaceData = useCallback(async (silent = false) => {
    if (!silent) {
      setWorkspaceLoading(true);
    }

    try {

      const [profileResult] = await Promise.allSettled([
        apiRequest<ProfileApiResponse>("/api/auth/me"),
      ]);

      const profileData = profileResult.status === "fulfilled" ? profileResult.value.data : undefined;
      const isStaffUser =
        profileData?.role === "agent" ||
        profileData?.role === "brokerAdmin" ||
        profileData?.role === "superAdmin";

      const requests = await Promise.allSettled([
        isStaffUser
          ? apiRequest<DashboardApiResponse>("/api/agents/dashboard")
          : Promise.resolve<DashboardApiResponse>({ data: undefined }),
        apiRequest<LookupsApiResponse>("/api/lookups/forms"),
        apiRequest<NotificationsApiResponse>("/api/notifications?limit=20"),
        apiRequest<MessagesApiResponse>("/api/messages?limit=20"),
        apiRequest<TransactionsApiResponse>("/api/transactions?limit=20"),
        isStaffUser
          ? apiRequest<StaffListingsApiResponse>("/api/listings?limit=24")
          : Promise.resolve<StaffListingsApiResponse>({ data: [] }),
      ]);

      const [dashboardResult, lookupsResult, notificationsResult, messagesResult, transactionsResult, listingsResult] =
        requests;

      const dashboardData = dashboardResult.status === "fulfilled" ? dashboardResult.value.data : undefined;
      const lookupsData = lookupsResult.status === "fulfilled" ? lookupsResult.value.data : undefined;
      const notificationsData = notificationsResult.status === "fulfilled" ? notificationsResult.value : undefined;
      const messagesData = messagesResult.status === "fulfilled" ? messagesResult.value : undefined;
      const transactionsData = transactionsResult.status === "fulfilled" ? transactionsResult.value.data : undefined;
      const listingsData = listingsResult.status === "fulfilled" ? listingsResult.value.data : undefined;
      if (profileData?.fullName) {
        setProfileName(profileData.fullName);
      }
      if (profileData?.avatar) {
        setProfileAvatar(profileData.avatar);
      }
      setProfileUserId(profileData?.id || "");
      setProfileEmail(profileData?.email || "");
      setProfileRole(profileData?.role);
      setProfileRoleLabel(roleToLabel(profileData?.role));

      const properties = lookupsData?.properties || [];
      const leads = lookupsData?.leads || [];
      const agents = lookupsData?.agents || [];
      const offers = lookupsData?.offers || [];
      const toursFromLookup = lookupsData?.tours || [];
      const stageCounts = dashboardData?.stageCounts || {};
      const upcomingFollowUps = dashboardData?.upcomingFollowUps || [];
      const notifications = notificationsData?.data || [];
      const messages = messagesData?.data || [];

      setLookupProperties(properties);
      setLookupLeads(leads);
      setLookupAgents(agents);

      const recentRecipientIds = Array.from(
        new Set(
          messages
            .flatMap((item) => [item.senderId || "", item.receiverId || ""])
            .filter((id) => id && id !== (profileData?.id || "")),
        ),
      );
      setMessageRecipientIds(recentRecipientIds);

      const propertyById = new Map(properties.map((property) => [property.id, property]));
      const leadById = new Map(leads.map((lead) => [lead.id, lead]));
      const followUpByLeadId = new Map(upcomingFollowUps.map((item) => [item.id, item]));

      const totalLeads = dashboardData?.kpis?.totalLeads ?? leads.length;
      const toursScheduled = dashboardData?.kpis?.toursScheduled ?? toursFromLookup.length;
      const offersInPipeline =
      dashboardData?.kpis?.offersInPipeline ??
      offers.filter((offer) => offer.status === "submitted" || offer.status === "countered").length;
      const avgResponseSlaMinutes = Math.max(0, dashboardData?.kpis?.avgResponseSlaMinutes ?? 0);
      const pipelineOfferValue = offers
      .filter((offer) => offer.status === "submitted" || offer.status === "countered")
      .reduce((accumulator, offer) => accumulator + (offer.offeredPrice || 0), 0);

      setKpiItems([
      {
        label: "Total Leads",
        value: totalLeads.toLocaleString("en-US"),
        extra: `${Object.keys(stageCounts).length || 1} stages`,
        extraClass: "bg-[#9ff5c1]/30 text-[#167249]",
      },
      {
        label: "Response SLA",
        value: `${avgResponseSlaMinutes.toFixed(1)}m`,
        extra: "trending_down",
        extraClass: "text-[#0a6c44]",
        icon: true,
      },
      {
        label: "Tours Scheduled",
        value: toursScheduled.toLocaleString("en-US"),
        extra: `${upcomingFollowUps.length} upcoming`,
        extraClass: "text-slate-400",
      },
      {
        label: "Active Pipeline",
        value: formatCurrency(pipelineOfferValue || offersInPipeline * 100000, "USD"),
        extra: `${offersInPipeline} offers`,
        extraClass: "bg-[#ffdbcd] text-[#7d2d00]",
      },
    ]);

      const pipelineStageGroups = [
      { title: "New", stages: ["new"] },
      { title: "Contacted", stages: ["contacted", "qualified"] },
      { title: "Tour Planned", stages: ["tourPlanned"] },
      { title: "Offer", stages: ["offerSent", "negotiation"] },
    ];

      const nextPipelineColumns: PipelineColumn[] = pipelineStageGroups.map((group) => {
      const cards = leads
        .filter((lead) => group.stages.includes(lead.stage))
        .slice(0, 4)
        .map((lead) => {
          const property = propertyById.get(lead.propertyId);
          const followUp = followUpByLeadId.get(lead.id);

          return {
            id: lead.id,
            name: lead.fullName || "Unnamed Lead",
            property: property?.title || `${toTitleCase(lead.interestType)} Interest`,
            tag: stageDisplayName[lead.stage] || toTitleCase(lead.stage),
            tagClass: stageTagStyles[lead.stage] || "bg-[#f1ede7] text-[#43474d]",
            when: followUp?.nextFollowUpAt ? formatRelativeTime(followUp.nextFollowUpAt) : "In pipeline",
            borderClass: stageBorderStyles[lead.stage] || "border-slate-300",
          };
        });

      const count = group.stages.reduce((sum, stage) => sum + (stageCounts[stage] || 0), 0);

      return {
        title: group.title,
        count,
        cards,
      };
    });

      setPipelineItems(nextPipelineColumns);

      const fallbackPortfolio = properties.slice(0, 12).map((property) => ({
      id: property.id,
      title: property.title,
      location: property.city || "Unknown city",
      value: formatCurrency(property.price, property.currency || "USD"),
      stage: toTitleCase(property.purpose || "active"),
      stageClass: "bg-[#d1e4ff] text-[#00152a]",
      owner: property.ownerId ? `Owner ${property.ownerId.slice(-6).toUpperCase()}` : "Unassigned",
      propertyId: property.id,
    }));

      const mappedListings = Array.isArray(listingsData)
      ? listingsData.map((listing) => ({
          id: listing.id,
          title: listing.property?.title || "Untitled Listing",
          location: listing.property?.city || "Unknown city",
          value: formatCurrency(listing.property?.price || 0, listing.property?.currency || "USD"),
          stage: toTitleCase(listing.listingStatus || "published"),
          stageClass:
            listing.listingStatus === "published"
              ? "bg-[#9ff5c1]/40 text-[#167249]"
              : listing.listingStatus === "paused"
                ? "bg-[#ffdbcd] text-[#360f00]"
                : "bg-[#d1e4ff] text-[#00152a]",
          owner: "Workspace Agent",
          propertyId: listing.property?.id,
          backendId: listing.id,
        }))
      : [];

      setPortfolioItems(mappedListings.length > 0 ? mappedListings : fallbackPortfolio.length > 0 ? fallbackPortfolio : portfolioListings);

      const followUpTasks: TaskItem[] = upcomingFollowUps.slice(0, 6).map((lead) => ({
      id: `task-lead-${lead.id}`,
      title: `Follow up with ${lead.fullName || "lead"}`,
      subtitle: `Stage: ${stageDisplayName[lead.stage] || toTitleCase(lead.stage)} | ${toTitleCase(lead.interestType || "buy")}`,
      badge: lead.nextFollowUpAt ? formatRelativeTime(lead.nextFollowUpAt) : "Pending",
      badgeClass: "bg-[#f1ede7] text-[#74777e]",
      icon: "call",
      iconClass: "bg-[#ffdbcd] text-[#360f00]",
      leadId: lead.id,
      sourceType: "lead",
      sourceId: lead.id,
    }));

      const notificationTasks: TaskItem[] = notifications
      .filter((item) => !item.read)
      .slice(0, 2)
      .map((item) => ({
        id: `task-notification-${item.id}`,
        title: item.title,
        subtitle: "Unread notification requires follow-up.",
        badge: "Unread",
        badgeClass: "bg-[#ffdad6]/40 text-[#ba1a1a]",
        icon: "notifications",
        iconClass: "bg-[#d1e4ff] text-[#00152a]",
        sourceType: "notification",
        sourceId: item.id,
      }));

      const messageTasks: TaskItem[] = messages
      .filter((item) => !item.readAt)
      .slice(0, 2)
      .map((item) => ({
        id: `task-message-${item.id}`,
        title: "Review incoming message",
        subtitle: item.body || "Message requires review.",
        badge: "Inbox",
        badgeClass: "bg-[#f1ede7] text-[#74777e]",
        icon: "description",
        iconClass: "bg-[#d1e4ff] text-[#00152a]",
        sourceType: "message",
        sourceId: item.id,
      }));

      const nextTasks = [...followUpTasks, ...notificationTasks, ...messageTasks];
      setTaskItems(nextTasks.length > 0 ? nextTasks : tasks);

      const nextTours = toursFromLookup.slice(0, 8).map((tour) => {
      const lead = leadById.get(tour.leadId);
      const property = propertyById.get(tour.propertyId);
      const date = getTourDateParts(tour.confirmedSlot);

      return {
        id: tour.id,
        month: date.month,
        day: date.day,
        title: property?.title || "Tour Property",
        client: `Client: ${lead?.fullName || "Unknown"}`,
        time: tour.confirmedSlot ? date.time : `Status: ${toTitleCase(tour.status)}`,
        sourceTourId: tour.id,
        leadId: tour.leadId,
        propertyId: tour.propertyId,
      };
    });
      setTourItems(nextTours.length > 0 ? nextTours : tours);

      const offerAlerts: AlertItem[] = offers.slice(0, 3).map((offer) => {
      const property = propertyById.get(offer.propertyId);
      const status = toTitleCase(offer.status);

      return {
        id: `alert-offer-${offer.id}`,
        type: "Offer Update",
        badge: status.toUpperCase(),
        badgeClass: offer.status === "countered" ? "bg-[#e16f38]" : "bg-[#0a6c44]",
        title: property?.title || "Property Offer",
        priceLine: `Offer: ${formatCurrency(offer.offeredPrice || 0, "USD")}`,
        note: `Current status: ${status}`,
        sourceType: "offer",
        sourceId: offer.id,
      };
    });

      const notificationAlerts: AlertItem[] = notifications
      .filter((item) => !item.read)
      .slice(0, 2)
      .map((item) => ({
        id: `alert-notification-${item.id}`,
        type: "Notification",
        badge: "NEW",
        badgeClass: "bg-[#0a6c44]",
        title: item.title,
        priceLine: "Backend event received",
        note: `Created ${formatRelativeTime(item.createdAt)}`,
        sourceType: "notification",
        sourceId: item.id,
      }));

      const nextAlerts = [...offerAlerts, ...notificationAlerts];
      setAlertItems(nextAlerts.length > 0 ? nextAlerts : alerts);

      const closedTransactions = (transactionsData || []).filter(
        (transaction) => transaction.agreementStatus === "closed",
      ).length;

      const leadToTour = safePercent(stageCounts.tourPlanned || toursScheduled, Math.max(totalLeads, 1));
      const tourToOffer = safePercent(offersInPipeline, Math.max(stageCounts.tourPlanned || toursScheduled, 1));
      const offerToClose = safePercent(closedTransactions, Math.max(offers.length, 1));
      const slaCompliance = Math.max(0, Math.min(100, Math.round((1 - avgResponseSlaMinutes / 30) * 100)));

      setAnalyticsItems([
      {
        id: "metric-l2t",
        label: "Lead to Tour",
        value: leadToTour,
        trend: `${leadToTour >= 50 ? "+" : ""}${leadToTour}%`,
      },
      {
        id: "metric-t2o",
        label: "Tour to Offer",
        value: tourToOffer,
        trend: `${tourToOffer >= 35 ? "+" : ""}${tourToOffer}%`,
      },
      {
        id: "metric-o2c",
        label: "Offer to Close",
        value: offerToClose,
        trend: `${offerToClose >= 25 ? "+" : ""}${offerToClose}%`,
      },
      {
        id: "metric-response",
        label: "SLA Compliance",
        value: slaCompliance,
        trend: `${slaCompliance >= 80 ? "+" : ""}${slaCompliance}%`,
      },
    ]);

      const stageNewCount = stageCounts.new || 0;
      const stageNegotiationCount = stageCounts.negotiation || 0;
      const openNotificationCount = notificationsData?.meta?.unreadCount || notifications.filter((item) => !item.read).length;

      const dynamicInsights: InsightItem[] = [
      {
        id: "insight-stage-new",
        title: `${stageNewCount} new leads currently entering pipeline`,
        summary: "Top-of-funnel intake changed based on live lead stage distribution.",
        impact: stageNewCount > 10 ? "High" : "Medium",
        action: "Prioritize first-contact tasks to protect response-time targets.",
      },
      {
        id: "insight-negotiation",
        title: `${stageNegotiationCount} leads are in negotiation stage`,
        summary: "Negotiation load impacts both close rate and deal velocity.",
        impact: stageNegotiationCount > 5 ? "High" : "Medium",
        action: "Allocate senior agents to high-value negotiation records this week.",
      },
      {
        id: "insight-notifications",
        title: `${openNotificationCount} unread operational alerts`,
        summary: "Notifications and inbox events are now synced from backend streams.",
        impact: openNotificationCount > 5 ? "Medium" : "Low",
        action: "Clear unread alerts in the Support tab and resolve stale tickets.",
      },
    ];

      setInsightItems(dynamicInsights);

      const notificationTickets: SupportTicket[] = notifications.slice(0, 6).map((item, index) => ({
      id: `SUP-N-${String(index + 1).padStart(3, "0")}`,
      title: item.title,
      status: item.read ? "Resolved" : "Open",
      statusClass: getTicketStatusClass(item.read ? "Resolved" : "Open"),
      priority: item.read ? "Low" : item.channel === "sms" || item.channel === "push" ? "High" : "Medium",
      updated: formatRelativeTime(item.createdAt),
      sourceType: "notification",
      sourceId: item.id,
    }));

      const messageTickets: SupportTicket[] = messages.slice(0, 4).map((item, index) => ({
      id: `SUP-M-${String(index + 1).padStart(3, "0")}`,
      title: item.body ? `Message: ${item.body.slice(0, 64)}` : "Unread message follow-up",
      status: item.readAt ? "Resolved" : "In Progress",
      statusClass: getTicketStatusClass(item.readAt ? "Resolved" : "In Progress"),
      priority: item.readAt ? "Low" : "Medium",
      updated: formatRelativeTime(item.sentAt),
      sourceType: "message",
      sourceId: item.id,
    }));

      const nextTickets = [...notificationTickets, ...messageTickets];
      setTicketItems(nextTickets.length > 0 ? nextTickets : supportTickets);

      const hardFailures = [dashboardResult, lookupsResult, notificationsResult, messagesResult].every(
      (result) =>
        result.status === "rejected" &&
        result.reason instanceof ApiError &&
        (result.reason.status === 401 || result.reason.status === 403),
    );

      if (hardFailures) {
        setWorkspaceError("Live backend data is restricted for this session.");
      } else {
        setWorkspaceError(null);
      }
    } catch {
      setWorkspaceError("Unable to sync workspace data right now.");
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (kpiItems.length > 0 && !kpiItems.some((item) => item.label === selectedMetric)) {
      setSelectedMetric(kpiItems[0].label);
    }
  }, [kpiItems, selectedMetric]);

  useEffect(() => {
    const leadNames = pipelineItems.flatMap((column) => column.cards.map((card) => card.name));
    if (leadNames.length > 0 && !leadNames.includes(selectedLead)) {
      setSelectedLead(leadNames[0]);
    }
  }, [pipelineItems, selectedLead]);

  useEffect(() => {
    if (taskItems.length > 0 && !taskItems.some((item) => item.title === selectedTask)) {
      setSelectedTask(taskItems[0].title);
    }
  }, [taskItems, selectedTask]);

  useEffect(() => {
    if (portfolioItems.length > 0 && !portfolioItems.some((item) => item.title === selectedListing)) {
      setSelectedListing(portfolioItems[0].title);
    }
  }, [portfolioItems, selectedListing]);

  useEffect(() => {
    if (insightItems.length > 0 && !insightItems.some((item) => item.title === selectedInsight)) {
      setSelectedInsight(insightItems[0].title);
    }
  }, [insightItems, selectedInsight]);

  useEffect(() => {
    if (ticketItems.length > 0 && !ticketItems.some((item) => item.id === selectedTicket)) {
      setSelectedTicket(ticketItems[0].id);
    }
  }, [ticketItems, selectedTicket]);

  const query = searchTerm.trim().toLowerCase();
  const matchesQuery = (...values: string[]) =>
    query.length === 0 || values.join(" ").toLowerCase().includes(query);

  const filteredColumns = pipelineItems.map((column) => ({
    ...column,
    cards: column.cards.filter((card) => matchesQuery(card.name, card.property, card.tag)),
  }));

  const filteredTasks = taskItems.filter((task) => matchesQuery(task.title, task.subtitle, task.badge));
  const filteredTours = tourItems.filter((tour) => matchesQuery(tour.title, tour.client, tour.time));
  const filteredAlerts = alertItems.filter((alert) => matchesQuery(alert.title, alert.type, alert.note));
  const filteredPortfolio = portfolioItems.filter((item) =>
    matchesQuery(item.title, item.location, item.owner, item.stage),
  );
  const filteredInsights = insightItems.filter((item) => matchesQuery(item.title, item.summary, item.action));
  const filteredTickets = ticketItems.filter((ticket) => matchesQuery(ticket.id, ticket.title, ticket.status));

  const openTab = (tab: WorkspaceTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.push(`/workspace?${params.toString()}`);
    setActionMessage(`${tabTitles[tab]} opened`);
    setSearchTerm("");
  };

  const toggleTask = async (task: TaskItem) => {
    const nextCompleted = !completedTasks[task.id];

    setCompletedTasks((current) => ({
      ...current,
      [task.id]: nextCompleted,
    }));

    setActionMessage(nextCompleted ? `Completed: ${task.title}` : `Reopened: ${task.title}`);

    try {
      if (task.sourceType === "lead" && task.leadId) {
        await apiRequest(`/api/leads/${encodeURIComponent(task.leadId)}/stage`, {
          method: "PATCH",
          json: {
            stage: nextCompleted ? "qualified" : "contacted",
            notes: nextCompleted ? "Completed from workspace tasks." : "Reopened from workspace tasks.",
          },
        });
      }

      if (task.sourceType === "notification" && task.sourceId && nextCompleted) {
        await apiRequest(`/api/notifications/${encodeURIComponent(task.sourceId)}/read`, {
          method: "PATCH",
        });
      }

      if (task.sourceType === "message" && task.sourceId && nextCompleted) {
        await apiRequest(`/api/messages/${encodeURIComponent(task.sourceId)}/read`, {
          method: "PATCH",
        });
      }
    } catch (error) {
      setCompletedTasks((current) => ({
        ...current,
        [task.id]: !nextCompleted,
      }));
      setActionMessage(`Task sync failed: ${task.title}`);
      return;
    }

    await loadWorkspaceData(true);
  };

  const publishSelectedListing = async () => {
    if (listingActionInFlight) {
      return;
    }

    if (!selectedPortfolioItem?.backendId) {
      setActionMessage(`Unable to publish ${selectedListing}. Listing id is missing.`);
      return;
    }

    setListingActionInFlight("publish");
    setActionMessage(`Publishing update for ${selectedListing}...`);

    try {
      await apiRequest(`/api/listings/${encodeURIComponent(selectedPortfolioItem.backendId)}`, {
        method: "PATCH",
        json: {
          publishNow: true,
          listingStatus: "published",
          propertyStatus: "active",
        },
      });

      setActionMessage(`Published: ${selectedListing}`);
      await loadWorkspaceData(true);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setActionMessage("Publish requires staff permission.");
      } else if (error instanceof ApiError && error.message) {
        setActionMessage(`Publish failed: ${error.message}`);
      } else {
        setActionMessage(`Unable to publish ${selectedListing}`);
      }
    } finally {
      setListingActionInFlight(null);
    }
  };

  const scheduleSelectedTour = async () => {
    if (listingActionInFlight) {
      return;
    }

    if (!selectedPortfolioItem?.propertyId) {
      setActionMessage(`Unable to schedule tour for ${selectedListing}. Property link is missing.`);
      return;
    }

    const leadForListing =
      lookupLeads.find(
        (lead) =>
          lead.propertyId === selectedPortfolioItem.propertyId &&
          lead.stage !== "closedWon" &&
          lead.stage !== "closedLost",
      ) || lookupLeads.find((lead) => lead.propertyId === selectedPortfolioItem.propertyId) || lookupLeads[0];

    if (!leadForListing?.id) {
      setActionMessage(`No lead found for ${selectedListing}. Add or assign a lead first.`);
      return;
    }

    setListingActionInFlight("tour");
    setActionMessage(`Scheduling tour for ${selectedListing}...`);

    try {
      const payload: {
        leadId: string;
        propertyId: string;
        requestedSlots: string[];
        feedback: string;
        agentId?: string;
      } = {
        leadId: leadForListing.id,
        propertyId: selectedPortfolioItem.propertyId,
        requestedSlots: getNextTourSlots(),
        feedback: `Requested from workspace for ${selectedListing}.`,
      };

      if (leadForListing.assignedAgentId) {
        payload.agentId = leadForListing.assignedAgentId;
      }

      await apiRequest("/api/tours/request", {
        method: "POST",
        json: payload,
      });

      setActionMessage(`Tour requested for ${selectedListing}`);
      await loadWorkspaceData(true);

      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", "tasks");
      router.push(`/workspace?${params.toString()}`);
    } catch (error) {
      if (error instanceof ApiError && error.message) {
        setActionMessage(`Tour scheduling failed: ${error.message}`);
      } else {
        setActionMessage(`Unable to schedule tour for ${selectedListing}`);
      }
    } finally {
      setListingActionInFlight(null);
    }
  };

  const generateSelectedListingReport = async () => {
    if (listingActionInFlight) {
      return;
    }

    if (!selectedPortfolioItem) {
      setActionMessage("Select a listing before generating report.");
      return;
    }

    setListingActionInFlight("report");
    setActionMessage(`Generating report for ${selectedListing}...`);

    const generatedAt = new Date().toISOString();
    const fileStamp = generatedAt.replace(/[.:]/g, "-");

    try {
      const report = await apiRequest<{
        data?: {
          generatedAt: string;
          leadStageCounts: Record<string, number>;
          leadInterestCounts: Record<string, number>;
          offerStatusSummary: Record<string, { count: number; averagePrice: number }>;
          tourStatusCounts: Record<string, number>;
          transactionStatusSummary: Record<string, { count: number; totalValue: number }>;
        };
      }>("/api/admin/reports/pipeline");

      downloadJsonFile(
        {
          source: "admin-pipeline",
          generatedAt,
          role: profileRole || "unknown",
          activeListing: selectedPortfolioItem,
          pipeline: report.data,
        },
        `pipeline-report-${fileStamp}.json`,
      );

      setActionMessage(`Pipeline report downloaded for ${selectedListing}`);
      return;
    } catch (error) {
      const fallbackPayload = {
        source: "workspace-local",
        generatedAt,
        role: profileRole || "unknown",
        activeListing: selectedPortfolioItem,
        totals: {
          kpis: kpiItems.length,
          portfolio: portfolioItems.length,
          leads: lookupLeads.length,
          properties: lookupProperties.length,
          tours: tourItems.length,
          tickets: ticketItems.length,
        },
        kpis: kpiItems,
        analytics: analyticsItems,
        tours: tourItems,
        tickets: ticketItems,
        insights: insightItems,
      };

      downloadJsonFile(fallbackPayload, `workspace-report-${fileStamp}.json`);

      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setActionMessage(`Downloaded role-scoped report for ${selectedListing}`);
      } else if (error instanceof ApiError && error.message) {
        setActionMessage(`Downloaded local report after API failure: ${error.message}`);
      } else {
        setActionMessage(`Downloaded local report for ${selectedListing}`);
      }
    } finally {
      setListingActionInFlight(null);
    }
  };

  const markTicketResolved = async () => {
    if (!selectedTicketItem) {
      return;
    }

    try {
      if (selectedTicketItem.sourceType === "notification" && selectedTicketItem.sourceId) {
        await apiRequest(`/api/notifications/${encodeURIComponent(selectedTicketItem.sourceId)}/read`, {
          method: "PATCH",
        });
      } else if (selectedTicketItem.sourceType === "message" && selectedTicketItem.sourceId) {
        await apiRequest(`/api/messages/${encodeURIComponent(selectedTicketItem.sourceId)}/read`, {
          method: "PATCH",
        });
      }

      setActionMessage(`Resolved ticket ${selectedTicketItem.id}`);
      await loadWorkspaceData(true);
    } catch (error) {
      setActionMessage(`Unable to resolve ${selectedTicketItem.id}`);
    }
  };

  const saveWorkspaceSettings = async () => {
    const automationCalls: Promise<unknown>[] = [];

    if (autoAssign) {
      automationCalls.push(
        apiRequest("/api/jobs/leads/routing", {
          method: "POST",
          json: {
            limit: 120,
          },
        }),
      );
    }

    if (emailAlerts || smsAlerts) {
      automationCalls.push(
        apiRequest("/api/jobs/leads/sla", {
          method: "POST",
          json: {
            slaMinutes: emailAlerts ? 15 : 30,
            escalationMinutes: smsAlerts ? 10 : 30,
          },
        }),
      );
    }

    if (automationCalls.length === 0) {
      setActionMessage("No automation selected. Settings kept locally.");
      return;
    }

    const settled = await Promise.allSettled(automationCalls);
    const succeeded = settled.filter((item) => item.status === "fulfilled").length;

    if (succeeded > 0) {
      setActionMessage(`Settings saved with ${succeeded} backend automation run(s).`);
      await loadWorkspaceData(true);
      return;
    }

    setActionMessage("Settings save requires broker admin permission.");
  };

  const runAutoPrioritization = async () => {
    const jobs = await Promise.allSettled([
      apiRequest("/api/jobs/leads/routing", {
        method: "POST",
        json: {
          limit: 120,
        },
      }),
      apiRequest("/api/jobs/leads/sla", {
        method: "POST",
        json: {
          slaMinutes: 15,
          escalationMinutes: 30,
        },
      }),
    ]);

    const succeeded = jobs.filter((item) => item.status === "fulfilled").length;

    if (succeeded > 0) {
      setActionMessage(`Auto-prioritization synced with ${succeeded} backend job(s).`);
      await loadWorkspaceData(true);
      return;
    }

    setActionMessage("Auto-prioritization requires broker admin permission.");
  };

  const refreshPipelineBoard = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("pipeline-refresh");
    setActionMessage("Refreshing pipeline board...");

    try {
      await loadWorkspaceData(true);
      setActionMessage("Pipeline board refreshed from backend.");
    } catch {
      setActionMessage("Unable to refresh pipeline board right now.");
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const openTourContext = async (tour: TourItem) => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("tour-context");
    setActionMessage(`Loading tour context for ${tour.title}...`);

    try {
      if (tour.leadId) {
        const lead = lookupLeads.find((item) => item.id === tour.leadId);
        if (lead?.fullName) {
          setSelectedLead(lead.fullName);
        }
      }

      await loadWorkspaceData(true);

      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", "pipeline");
      router.push(`/workspace?${params.toString()}`);

      setActionMessage(`Tour context loaded: ${tour.title}`);
    } catch {
      setActionMessage(`Tour opened: ${tour.title}`);
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const openAlertContext = async (alert: AlertItem) => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("alert-context");
    setActionMessage(`Opening alert: ${alert.title}...`);

    try {
      if (alert.sourceType === "notification" && alert.sourceId) {
        await apiRequest(`/api/notifications/${encodeURIComponent(alert.sourceId)}/read`, {
          method: "PATCH",
        });
      }

      await loadWorkspaceData(true);

      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", alert.sourceType === "offer" ? "pipeline" : "support");
      router.push(`/workspace?${params.toString()}`);

      setActionMessage(`Alert synced: ${alert.title}`);
    } catch {
      setActionMessage(`Alert opened: ${alert.title}`);
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const inspectMetricBar = async (metricLabel: string) => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("metric-inspect");
    setSelectedMetric(metricLabel);
    setActionMessage(`Inspecting ${metricLabel}...`);

    try {
      await loadWorkspaceData(true);
      setActionMessage(`${metricLabel} inspected with backend sync.`);
    } catch {
      setActionMessage(`${metricLabel} inspected.`);
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const exportWeeklyAnalyticsReport = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("analytics-report");
    setActionMessage("Generating weekly analytics report...");

    const generatedAt = new Date().toISOString();
    const fileStamp = generatedAt.replace(/[.:]/g, "-");

    try {
      const report = await apiRequest<{
        data?: {
          generatedAt: string;
          leadStageCounts: Record<string, number>;
          leadInterestCounts: Record<string, number>;
          offerStatusSummary: Record<string, { count: number; averagePrice: number }>;
          tourStatusCounts: Record<string, number>;
          transactionStatusSummary: Record<string, { count: number; totalValue: number }>;
        };
      }>("/api/admin/reports/pipeline");

      downloadJsonFile(
        {
          source: "weekly-analytics-admin",
          generatedAt,
          role: profileRole || "unknown",
          kpis: kpiItems,
          analytics: analyticsItems,
          pipeline: report.data,
        },
        `weekly-analytics-${fileStamp}.json`,
      );

      setActionMessage("Weekly analytics report downloaded.");
    } catch (error) {
      const fallbackPayload = {
        source: "weekly-analytics-local",
        generatedAt,
        role: profileRole || "unknown",
        selectedMetric,
        kpis: kpiItems,
        analytics: analyticsItems,
        pipeline: pipelineItems,
        tours: tourItems,
      };

      downloadJsonFile(fallbackPayload, `weekly-analytics-local-${fileStamp}.json`);

      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setActionMessage("Downloaded role-scoped weekly analytics report.");
      } else if (error instanceof ApiError && error.message) {
        setActionMessage(`Downloaded local weekly report after API failure: ${error.message}`);
      } else {
        setActionMessage("Downloaded local weekly analytics report.");
      }
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const recalculateForecast = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    setWorkspaceActionInFlight("forecast");
    setActionMessage("Recalculating forecast from backend jobs...");

    const jobs = await Promise.allSettled([
      apiRequest("/api/jobs/leads/routing", {
        method: "POST",
        json: {
          limit: 120,
        },
      }),
      apiRequest("/api/jobs/leads/sla", {
        method: "POST",
        json: {
          slaMinutes: 15,
          escalationMinutes: 30,
        },
      }),
    ]);

    const succeeded = jobs.filter((item) => item.status === "fulfilled").length;

    if (succeeded > 0) {
      await loadWorkspaceData(true);
      setActionMessage(`Forecast recalculated with ${succeeded} backend job(s).`);
      setWorkspaceActionInFlight(null);
      return;
    }

    setActionMessage("Forecast recalculation requires broker admin permission.");
    setWorkspaceActionInFlight(null);
  };

  const sendActionsToTeam = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    if (teamRecipientIds.length === 0) {
      setActionMessage("No team recipient available for action dispatch.");
      return;
    }

    setWorkspaceActionInFlight("insight-dispatch");
    setActionMessage("Dispatching recommended actions to team...");

    const recipientIds = teamRecipientIds.slice(0, 3);
    const baseTitle = `Action dispatch: ${selectedInsight}`;

    try {
      if (profileRole === "brokerAdmin" || profileRole === "superAdmin") {
        const dispatched = await Promise.allSettled(
          recipientIds.map((userId) =>
            apiRequest("/api/notifications", {
              method: "POST",
              json: {
                userId,
                channel: "inApp",
                title: baseTitle,
                payload: {
                  source: "workspace.insights",
                  insight: selectedInsight,
                  sender: profileName,
                },
              },
            }),
          ),
        );

        const succeeded = dispatched.filter((item) => item.status === "fulfilled").length;
        if (succeeded > 0) {
          setActionMessage(`Recommended actions sent to ${succeeded} team member(s).`);
          await loadWorkspaceData(true);
          return;
        }
      }

      const directReceiverId = recipientIds[0];
      await apiRequest("/api/messages", {
        method: "POST",
        json: {
          receiverId: directReceiverId,
          type: "system",
          body: `${baseTitle}. Sender: ${profileEmail || profileName}.`,
        },
      });

      setActionMessage("Recommended actions sent to team via inbox message.");
      await loadWorkspaceData(true);
    } catch (error) {
      if (error instanceof ApiError && error.message) {
        setActionMessage(`Action dispatch failed: ${error.message}`);
      } else {
        setActionMessage("Unable to dispatch actions right now.");
      }
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const createSupportTicket = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    if (teamRecipientIds.length === 0) {
      setActionMessage("No support recipient is available.");
      return;
    }

    setWorkspaceActionInFlight("support-create");
    setActionMessage("Creating support ticket...");

    try {
      await apiRequest("/api/messages", {
        method: "POST",
        json: {
          receiverId: teamRecipientIds[0],
          type: "system",
          body: `Support ticket created from workspace by ${profileEmail || profileName}. Context: ${selectedTicket}.`,
        },
      });

      await loadWorkspaceData(true);
      setActionMessage("Support ticket created and routed to team.");
    } catch (error) {
      if (error instanceof ApiError && error.message) {
        setActionMessage(`Support ticket creation failed: ${error.message}`);
      } else {
        setActionMessage("Unable to create support ticket right now.");
      }
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  const escalateSelectedTicket = async () => {
    if (workspaceActionInFlight) {
      return;
    }

    if (!selectedTicketItem) {
      setActionMessage("Select a ticket before escalation.");
      return;
    }

    if (teamRecipientIds.length === 0) {
      setActionMessage("No escalation recipient is available.");
      return;
    }

    setWorkspaceActionInFlight("support-escalate");
    setActionMessage(`Escalating ${selectedTicketItem.id}...`);

    try {
      await apiRequest("/api/messages", {
        method: "POST",
        json: {
          receiverId: teamRecipientIds[0],
          type: "system",
          body: `Escalation requested for ${selectedTicketItem.id} (${selectedTicketItem.priority} priority): ${selectedTicketItem.title}.`,
        },
      });

      if (selectedTicketItem.sourceType === "notification" && selectedTicketItem.sourceId) {
        await apiRequest(`/api/notifications/${encodeURIComponent(selectedTicketItem.sourceId)}/read`, {
          method: "PATCH",
        });
      }

      await loadWorkspaceData(true);
      setActionMessage(`Escalation sent for ${selectedTicketItem.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.message) {
        setActionMessage(`Escalation failed: ${error.message}`);
      } else {
        setActionMessage(`Unable to escalate ${selectedTicketItem.id}`);
      }
    } finally {
      setWorkspaceActionInFlight(null);
    }
  };

  return (
    <div className="flex min-h-screen overflow-hidden bg-[#fdf9f3] font-body text-[#1c1c18]">
      <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col gap-2 border-r border-[#0b2a47] bg-[#00152a] px-4 py-6 font-['Source_Sans_3'] tracking-normal shadow-[8px_0_24px_-18px_rgba(1,15,31,0.9)]">
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-[#4c7aa4]/45 bg-[linear-gradient(140deg,rgba(49,102,150,0.35),rgba(8,30,53,0.2))] px-4 py-3 shadow-[0_16px_30px_-20px_rgba(2,20,38,0.95)] backdrop-blur-md">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#00152a] text-lg font-bold text-white ring-1 ring-[#12395d]">
            <img
              alt={profileName}
              className="h-full w-full object-cover"
              src={profileAvatar}
            />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-[#ffff]">{profileName}</h2>
            <p className="text-xs text-[#6f95b9]">{profileRoleLabel}</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {sidebarPrimaryTabs.map((tab) => (
            <button
              key={tab.tab}
              type="button"
              onClick={() => openTab(tab.tab)}
              className={
                activeTab === tab.tab
                  ? "flex items-center gap-3 rounded-xl border border-[#5f88ad]/45 bg-[linear-gradient(140deg,rgba(86,138,184,0.38),rgba(12,48,82,0.28))] px-4 py-3 text-left font-bold text-[#E16F38] shadow-[0_12px_20px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md transition-all active:scale-95"
                  : "flex items-center gap-3 rounded-xl border border-transparent bg-[rgba(11,43,73,0.12)] px-4 py-3 text-left text-[#8da7c4] backdrop-blur-sm transition-all duration-200 hover:translate-x-1 hover:border-[#4b79a0]/45 hover:bg-[linear-gradient(140deg,rgba(71,118,159,0.3),rgba(8,30,53,0.24))] hover:text-[#d4e7ff]"
              }
            >
              <AppIcon name={tab.icon} className="h-5 w-5" filled={activeTab === tab.tab} />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => {
            openTab("portfolio");
            setActionMessage("New listing workflow opened");
          }}
          className="mx-4 mt-6 rounded-lg border border-[#31567f] bg-[#0f2f52] px-4 py-3 text-sm font-bold text-[#d7e7f7] shadow-lg transition-all active:scale-95 hover:bg-[#15395f] hover:shadow-xl"
        >
          Add New Listing
        </button>

        <div className="mt-auto border-t border-[#103257] pt-6">
          {sidebarSecondaryTabs.map((tab) => (
            <button
              key={tab.tab}
              type="button"
              onClick={() => openTab(tab.tab)}
              className={
                activeTab === tab.tab
                  ? "flex w-full items-center gap-3 rounded-xl border border-[#5f88ad]/45 bg-[linear-gradient(140deg,rgba(86,138,184,0.38),rgba(12,48,82,0.28))] px-4 py-3 text-left font-bold text-[#82f4be] shadow-[0_12px_20px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md"
                  : "flex w-full items-center gap-3 rounded-xl border border-transparent bg-[rgba(11,43,73,0.12)] px-4 py-3 text-left text-[#8da7c4] backdrop-blur-sm transition-all duration-200 hover:translate-x-1 hover:border-[#4b79a0]/45 hover:bg-[linear-gradient(140deg,rgba(71,118,159,0.3),rgba(8,30,53,0.24))] hover:text-[#d4e7ff]"
              }
            >
              <AppIcon name={tab.icon} className="h-5 w-5" filled={activeTab === tab.tab} />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </aside>

      <main className="ml-64 flex h-screen flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between bg-[#fdf9f3]/85 px-10 backdrop-blur-xl">
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#00152a]">{tabTitles[activeTab]}</h1>
            <p className="text-sm text-[#5c6776]">{tabDescriptions[activeTab]}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#74777e]">
                <AppIcon name="search" className="h-5 w-5" />
              </span>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-72 rounded-lg border-none bg-[#f7f3ed] py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#c3c6ce]/40"
                placeholder={searchPlaceholders[activeTab]}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                openTab("support");
                setActionMessage("Support inbox opened");
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#f7f3ed] text-[#00152a]"
            >
              <AppIcon name="notifications" className="h-5 w-5" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#e16f38]" />
            </button>
          </div>
        </header>

        <div className="px-10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#e8eef5] px-4 py-1 text-xs font-semibold text-[#294a6d]">
              <span className="h-2 w-2 rounded-full bg-[#0a6c44]" />
              {actionMessage}
            </div>

            {workspaceLoading && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#f1ede7] px-4 py-1 text-xs font-semibold text-[#43474d]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#e16f38]" />
                Syncing backend...
              </div>
            )}

            {workspaceError && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#ffdad6]/60 px-4 py-1 text-xs font-semibold text-[#ba1a1a]">
                <span className="h-2 w-2 rounded-full bg-[#ba1a1a]" />
                {workspaceError}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8 px-10 pb-12 pt-4">
          {activeTab === "pipeline" && (
            <>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-4">
                {kpiItems.map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => {
                      setSelectedMetric(kpi.label);
                      setActionMessage(`${kpi.label} metrics focused`);
                    }}
                    className={`editorial-shadow rounded-xl bg-white p-6 text-left transition-all hover:bg-[#fdf9f3] ${
                      selectedMetric === kpi.label ? "ring-2 ring-[#00152a]/20" : ""
                    }`}
                  >
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#43474d]">{kpi.label}</p>
                    <div className="flex items-end justify-between">
                      <span className="font-['IBM_Plex_Sans'] text-4xl font-semibold text-[#00152a]">{kpi.value}</span>
                      {kpi.icon ? (
                        <span className={kpi.extraClass}>
                          <AppIcon name="trending_down" className="h-4 w-4" />
                        </span>
                      ) : (
                        <span className={`rounded px-2 py-1 text-xs font-bold ${kpi.extraClass}`}>{kpi.extra}</span>
                      )}
                    </div>
                  </button>
                ))}
              </section>

              <div className="grid h-full grid-cols-1 gap-8 xl:grid-cols-12">
                <div className="space-y-8 xl:col-span-8">
                  <section>
                    <div className="mb-6 flex items-center justify-between">
                      <h2 className="font-heading text-lg font-bold">Pipeline Board</h2>
                      <button
                        type="button"
                        onClick={() => {
                          void refreshPipelineBoard();
                        }}
                        className="flex items-center gap-1 text-sm font-semibold text-[#102a43]"
                      >
                        View Full Board <AppIcon name="arrow_forward" className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
                      {filteredColumns.map((column) => (
                        <article key={column.title} className="flex min-h-100 flex-col gap-3 rounded-xl bg-[#f7f3ed] p-3">
                          <div className="mb-1 flex items-center justify-between px-2">
                            <span className="text-xs font-bold uppercase tracking-tight text-[#43474d]">{column.title}</span>
                            <span className="rounded bg-[#e6e2dc] px-1.5 py-0.5 text-[10px] font-bold">
                              {column.cards.length || column.count}
                            </span>
                          </div>

                          {column.cards.length === 0 && (
                            <p className="rounded-lg bg-white px-3 py-2 text-xs text-[#6f7582]">No matching records.</p>
                          )}

                          {column.cards.map((card) => (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => {
                                setSelectedLead(card.name);
                                setActionMessage(`Selected lead: ${card.name}`);
                              }}
                              className={`rounded-lg bg-white p-4 text-left shadow-sm ${card.borderClass} ${
                                selectedLead === card.name ? "ring-2 ring-[#00152a]/20" : ""
                              }`}
                            >
                              <p className="mb-1 text-sm font-bold text-[#00152a]">{card.name}</p>
                              <p className="mb-3 text-[10px] uppercase tracking-[0.12em] text-[#43474d]">{card.property}</p>
                              <div className="flex items-center justify-between">
                                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${card.tagClass}`}>
                                  {card.tag}
                                </span>
                                <span className="text-[10px] text-slate-400">{card.when}</span>
                              </div>
                            </button>
                          ))}
                        </article>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h2 className="mb-6 font-heading text-lg font-bold">Prioritized Tasks</h2>
                    <div className="editorial-shadow overflow-hidden rounded-xl bg-white">
                      {filteredTasks.length === 0 && (
                        <p className="px-5 py-4 text-sm text-[#6f7582]">No matching tasks were found.</p>
                      )}

                      {filteredTasks.map((task, index) => (
                        <article
                          key={task.id}
                          className={`group flex items-center justify-between p-5 transition-colors hover:bg-[#fdf9f3] ${
                            index !== 0 ? "border-t border-[#e6e2dc]/40" : ""
                          } ${selectedTask === task.title ? "bg-[#fdf9f3]" : ""}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTask(task.title);
                              setActionMessage(`Task opened: ${task.title}`);
                            }}
                            className="flex items-center gap-4 text-left"
                          >
                            <div className={`flex h-10 w-10 items-center justify-center rounded ${task.iconClass}`}>
                              <AppIcon name={task.icon} className="h-5 w-5" />
                            </div>
                            <div>
                              <h4 className="font-bold text-[#00152a]">{task.title}</h4>
                              <p className="text-sm text-[#43474d]">{task.subtitle}</p>
                            </div>
                          </button>

                          <div className="flex items-center gap-3">
                            <span className={`rounded px-2 py-1 text-xs font-bold ${task.badgeClass}`}>{task.badge}</span>
                            <button
                              type="button"
                              onClick={() => {
                                void toggleTask(task);
                              }}
                              className="rounded-md border border-[#d0d4db] px-2 py-1 text-[11px] font-semibold text-[#33465f] hover:bg-white"
                            >
                              {completedTasks[task.id] ? "Reopen" : "Done"}
                            </button>
                            <span className="text-[#c3c6ce] transition-colors group-hover:text-[#00152a]">
                              <AppIcon name="chevron_right" className="h-4 w-4" />
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                </div>

                <aside className="space-y-8 xl:col-span-4">
                  <section className="rounded-xl bg-[#f7f3ed] p-6">
                    <h3 className="mb-6 flex items-center gap-2 font-heading text-base font-bold">
                      <AppIcon name="event_available" className="h-5 w-5 text-[#00152a]" />
                      Upcoming Tours
                    </h3>

                    <div className="space-y-4">
                      {filteredTours.length === 0 && <p className="text-sm text-[#6f7582]">No matching tours.</p>}

                      {filteredTours.map((tour) => (
                        <button
                          key={tour.id}
                          type="button"
                          onClick={() => {
                            void openTourContext(tour);
                          }}
                          className="flex w-full gap-4 rounded-lg px-1 py-1 text-left hover:bg-white/60"
                        >
                          <div className="h-fit rounded-lg bg-white px-3 py-2 text-center shadow-sm">
                            <p className="text-[10px] font-bold uppercase text-[#43474d]">{tour.month}</p>
                            <p className="font-numeric text-xl font-bold">{tour.day}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[#00152a]">{tour.title}</h4>
                            <p className="text-xs text-[#43474d]">{tour.client}</p>
                            <p className="text-xs font-medium text-[#43474d]">{tour.time}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-xl bg-[#102a43] p-6 text-white">
                    <h3 className="mb-4 flex items-center gap-2 font-heading text-base font-bold">
                      <AppIcon name="bolt" className="h-5 w-5 text-[#83d8a6]" />
                      Freshness Alerts
                    </h3>

                    <div className="space-y-5">
                      {filteredAlerts.length === 0 && (
                        <p className="rounded-lg bg-white/10 p-3 text-sm text-[#d1e4ff]">No matching alerts.</p>
                      )}

                      {filteredAlerts.map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            void openAlertContext(alert);
                          }}
                          className="w-full rounded-lg bg-white/10 p-3 text-left backdrop-blur-sm transition hover:bg-white/15"
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a92b0]">{alert.type}</span>
                            <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${alert.badgeClass}`}>{alert.badge}</span>
                          </div>
                          <h4 className="text-sm font-semibold">{alert.title}</h4>
                          <p className="text-[11px] text-[#b0c9e8]">{alert.priceLine}</p>
                          <p className="mt-2 text-[11px] italic text-[#d1e4ff]">{alert.note}</p>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-xl bg-[#f1ede7] p-6">
                    <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#43474d]">Live Focus</p>
                    <p className="text-sm text-[#1c1c18]">
                      Current lead: <span className="font-bold">{selectedLead}</span>
                    </p>
                    <p className="mt-2 text-sm text-[#1c1c18]">
                      Current metric: <span className="font-bold">{selectedMetric}</span>
                    </p>
                  </section>
                </aside>
              </div>
            </>
          )}

          {activeTab === "portfolio" && (
            <>
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPortfolio.map((listing) => (
                  <button
                    key={listing.id}
                    type="button"
                    onClick={() => {
                      setSelectedListing(listing.title);
                      setActionMessage(`Listing opened: ${listing.title}`);
                    }}
                    className={`rounded-xl border border-[#e2e8f0] bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                      selectedListing === listing.title ? "ring-2 ring-[#102a43]/25" : ""
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-heading text-lg font-bold text-[#00152a]">{listing.title}</p>
                      <span className={`rounded px-2 py-1 text-xs font-bold ${listing.stageClass}`}>{listing.stage}</span>
                    </div>
                    <p className="text-sm text-[#43474d]">{listing.location}</p>
                    <p className="mt-3 font-numeric text-2xl font-semibold text-[#00152a]">{listing.value}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.12em] text-[#74777e]">Owner: {listing.owner}</p>
                  </button>
                ))}
              </section>

              <section className="rounded-xl bg-white p-6 shadow-sm">
                <h3 className="font-heading text-xl font-bold text-[#00152a]">Selected Listing Actions</h3>
                <p className="mt-2 text-sm text-[#43474d]">
                  Active listing: <span className="font-semibold text-[#00152a]">{selectedListing}</span>
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void publishSelectedListing();
                    }}
                    disabled={listingActionInFlight !== null}
                    className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 hover:bg-[#0d2743]"
                  >
                    {listingActionInFlight === "publish" ? "Publishing..." : "Publish Update"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void scheduleSelectedTour();
                    }}
                    disabled={listingActionInFlight !== null}
                    className="rounded-lg bg-[#f1ede7] px-4 py-2 text-sm font-bold text-[#00152a] transition disabled:cursor-not-allowed disabled:opacity-60 hover:bg-[#e6e2dc]"
                  >
                    {listingActionInFlight === "tour" ? "Scheduling..." : "Schedule Tour"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void generateSelectedListingReport();
                    }}
                    disabled={listingActionInFlight !== null}
                    className="rounded-lg bg-[#d1e4ff] px-4 py-2 text-sm font-bold text-[#00152a] transition disabled:cursor-not-allowed disabled:opacity-60 hover:bg-[#bfd8fb]"
                  >
                    {listingActionInFlight === "report" ? "Generating..." : "Generate Report"}
                  </button>
                </div>
              </section>
            </>
          )}

          {activeTab === "analytics" && (
            <>
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {analyticsItems.map((metric) => (
                  <button
                    key={metric.id}
                    type="button"
                    onClick={() => {
                      setSelectedMetric(metric.label);
                      setActionMessage(`Analyzing ${metric.label}`);
                    }}
                    className={`rounded-xl bg-white p-5 text-left shadow-sm transition hover:shadow-md ${
                      selectedMetric === metric.label ? "ring-2 ring-[#102a43]/25" : ""
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#74777e]">{metric.label}</p>
                    <p className="mt-2 font-numeric text-3xl font-semibold text-[#00152a]">{metric.value}%</p>
                    <p className="mt-1 text-xs font-bold text-[#0a6c44]">{metric.trend}</p>
                  </button>
                ))}
              </section>

              <section className="rounded-xl bg-white p-6 shadow-sm">
                <h3 className="font-heading text-xl font-bold text-[#00152a]">Conversion Funnel Snapshot</h3>
                <div className="mt-5 space-y-3">
                  {analyticsItems.map((metric) => (
                    <button
                      key={`bar-${metric.id}`}
                      type="button"
                      onClick={() => {
                        void inspectMetricBar(metric.label);
                      }}
                      className="w-full text-left"
                    >
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-semibold text-[#1f334d]">{metric.label}</span>
                        <span className="font-numeric text-[#1f334d]">{metric.value}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#e6e2dc]">
                        <div className="h-full bg-[#0a6c44]" style={{ width: `${metric.value}%` }} />
                      </div>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void exportWeeklyAnalyticsReport();
                    }}
                    className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white"
                  >
                    Export Weekly Report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void recalculateForecast();
                    }}
                    className="rounded-lg bg-[#f1ede7] px-4 py-2 text-sm font-bold text-[#00152a]"
                  >
                    Recalculate Forecast
                  </button>
                </div>
              </section>
            </>
          )}

          {activeTab === "tasks" && (
            <>
              <section className="rounded-xl bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-heading text-xl font-bold text-[#00152a]">Task Operations</h3>
                  <button
                    type="button"
                    onClick={() => {
                      void runAutoPrioritization();
                    }}
                    className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white"
                  >
                    Run Auto Prioritization
                  </button>
                </div>
                <div className="space-y-3">
                  {filteredTasks.map((task) => (
                    <article
                      key={task.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e6e2dc] p-4 ${
                        completedTasks[task.id] ? "bg-[#f3f7f4]" : "bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTask(task.title);
                          setActionMessage(`Task opened: ${task.title}`);
                        }}
                        className="flex items-center gap-3 text-left"
                      >
                        <div className={`flex h-10 w-10 items-center justify-center rounded ${task.iconClass}`}>
                          <AppIcon name={task.icon} className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-[#00152a]">{task.title}</p>
                          <p className="text-sm text-[#5b6775]">{task.subtitle}</p>
                        </div>
                      </button>

                      <div className="flex items-center gap-3">
                        <span className={`rounded px-2 py-1 text-xs font-bold ${task.badgeClass}`}>{task.badge}</span>
                        <button
                          type="button"
                          onClick={() => {
                            void toggleTask(task);
                          }}
                          className="rounded-md border border-[#d0d4db] px-3 py-1 text-xs font-semibold text-[#33465f]"
                        >
                          {completedTasks[task.id] ? "Reopen" : "Complete"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="rounded-xl bg-[#f1ede7] p-6">
                <p className="text-sm text-[#43474d]">
                  Active task: <span className="font-semibold text-[#00152a]">{selectedTask}</span>
                </p>
              </section>
            </>
          )}

          {activeTab === "insights" && (
            <>
              <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                {filteredInsights.map((insight) => (
                  <button
                    key={insight.id}
                    type="button"
                    onClick={() => {
                      setSelectedInsight(insight.title);
                      setActionMessage(`Insight opened: ${insight.title}`);
                    }}
                    className={`rounded-xl border border-[#e6e2dc] bg-white p-5 text-left shadow-sm transition hover:shadow-md ${
                      selectedInsight === insight.title ? "ring-2 ring-[#102a43]/25" : ""
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#74777e]">Impact: {insight.impact}</p>
                    <h4 className="mt-2 font-heading text-lg font-bold text-[#00152a]">{insight.title}</h4>
                    <p className="mt-3 text-sm text-[#4a5666]">{insight.summary}</p>
                    <p className="mt-4 text-xs font-semibold text-[#1f4a70]">{insight.action}</p>
                  </button>
                ))}
              </section>

              <section className="rounded-xl bg-white p-6 shadow-sm">
                <h3 className="font-heading text-xl font-bold text-[#00152a]">Action Console</h3>
                <p className="mt-2 text-sm text-[#43474d]">
                  Current insight: <span className="font-semibold text-[#00152a]">{selectedInsight}</span>
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void loadWorkspaceData(true);
                      setActionMessage("Insight digest refreshed from backend.");
                    }}
                    className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white"
                  >
                    Refresh Insights
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void sendActionsToTeam();
                    }}
                    className="rounded-lg bg-[#d1e4ff] px-4 py-2 text-sm font-bold text-[#00152a]"
                  >
                    Send Actions to Team
                  </button>
                </div>
              </section>
            </>
          )}

          {activeTab === "settings" && (
            <section className="rounded-xl bg-white p-6 shadow-sm">
              <h3 className="font-heading text-xl font-bold text-[#00152a]">Automation and Notification Settings</h3>
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-[#e6e2dc] px-4 py-3">
                  <div>
                    <p className="font-semibold text-[#00152a]">Email Alerts</p>
                    <p className="text-sm text-[#5b6775]">Receive daily digest and critical workflow updates.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailAlerts((value) => !value);
                      setActionMessage(`Email alerts ${!emailAlerts ? "enabled" : "disabled"}`);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      emailAlerts ? "bg-[#9ff5c1]/40 text-[#167249]" : "bg-[#e6e2dc] text-[#43474d]"
                    }`}
                  >
                    {emailAlerts ? "On" : "Off"}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#e6e2dc] px-4 py-3">
                  <div>
                    <p className="font-semibold text-[#00152a]">SMS Escalation</p>
                    <p className="text-sm text-[#5b6775]">Send SMS on missed SLA escalations.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSmsAlerts((value) => !value);
                      setActionMessage(`SMS escalation ${!smsAlerts ? "enabled" : "disabled"}`);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      smsAlerts ? "bg-[#9ff5c1]/40 text-[#167249]" : "bg-[#e6e2dc] text-[#43474d]"
                    }`}
                  >
                    {smsAlerts ? "On" : "Off"}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#e6e2dc] px-4 py-3">
                  <div>
                    <p className="font-semibold text-[#00152a]">Auto Assignment</p>
                    <p className="text-sm text-[#5b6775]">Route new leads based on location and load.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoAssign((value) => !value);
                      setActionMessage(`Auto assignment ${!autoAssign ? "enabled" : "disabled"}`);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      autoAssign ? "bg-[#9ff5c1]/40 text-[#167249]" : "bg-[#e6e2dc] text-[#43474d]"
                    }`}
                  >
                    {autoAssign ? "On" : "Off"}
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    void saveWorkspaceSettings();
                  }}
                  className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white"
                >
                  Save Workspace Settings
                </button>
              </div>
            </section>
          )}

          {activeTab === "support" && (
            <>
              <section className="rounded-xl bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-heading text-xl font-bold text-[#00152a]">Active Support Tickets</h3>
                  <button
                    type="button"
                    onClick={() => {
                      void createSupportTicket();
                    }}
                    className="rounded-lg bg-[#00152a] px-4 py-2 text-sm font-bold text-white"
                  >
                    Create Ticket
                  </button>
                </div>

                <div className="space-y-3">
                  {filteredTickets.map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() => {
                        setSelectedTicket(ticket.id);
                        setActionMessage(`Ticket opened: ${ticket.id}`);
                      }}
                      className={`w-full rounded-lg border border-[#e6e2dc] p-4 text-left transition hover:bg-[#fdf9f3] ${
                        selectedTicket === ticket.id ? "ring-2 ring-[#102a43]/25" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#74777e]">{ticket.id}</p>
                          <p className="mt-1 font-semibold text-[#00152a]">{ticket.title}</p>
                        </div>
                        <div className="text-right">
                          <span className={`rounded px-2 py-1 text-xs font-bold ${ticket.statusClass}`}>{ticket.status}</span>
                          <p className="mt-1 text-xs text-[#5b6775]">
                            {ticket.priority} Priority - {ticket.updated}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-xl bg-[#f1ede7] p-6">
                <p className="text-sm text-[#43474d]">
                  Active ticket: <span className="font-semibold text-[#00152a]">{selectedTicket}</span>
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void escalateSelectedTicket();
                    }}
                    className="rounded-lg bg-[#ffdbcd] px-4 py-2 text-sm font-bold text-[#360f00]"
                  >
                    Escalate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void markTicketResolved();
                    }}
                    className="rounded-lg bg-[#9ff5c1]/50 px-4 py-2 text-sm font-bold text-[#167249]"
                  >
                    Mark Resolved
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
