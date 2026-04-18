"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/workspace", label: "Workspace" },
  { href: "/listings", label: "Listings" },
  { href: "/agent/dashboard", label: "Agent" },
  { href: "/tours", label: "Tours" },
  { href: "/offers", label: "Offers" },
  { href: "/admin/reports", label: "Admin" },
  { href: "/account", label: "Account" },
  { href: "/auth/login", label: "Login" },
  { href: "/auth/register", label: "Register" },
];

export function FeatureNav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[color:var(--border)] bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 py-4 sm:px-6 lg:px-8">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-3 py-1 text-sm font-semibold transition ${
                isActive
                  ? "bg-[color:var(--ink)] text-white"
                  : "bg-[color:var(--sand)] text-[color:var(--body)] hover:bg-[color:var(--ink)]/10"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
