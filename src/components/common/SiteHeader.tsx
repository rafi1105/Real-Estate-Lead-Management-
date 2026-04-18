import Link from "next/link";
import type { ReactNode } from "react";

const navLinks = [
  { href: "/", label: "Discover" },
  { href: "/listings", label: "Collections" },
  { href: "/neighborhoods", label: "Neighborhoods" },
  { href: "/workspace", label: "Intelligence" },
];

type SiteHeaderProps = {
  activePath?: string;
  rightSlot?: ReactNode;
  showAgentPortal?: boolean;
  showListProperty?: boolean;
};

function isActiveLink(activePath: string | undefined, href: string) {
  if (!activePath) {
    return false;
  }

  if (href === "/") {
    return activePath === "/";
  }

  return activePath === href || activePath.startsWith(`${href}/`);
}

export function SiteHeader({
  activePath,
  rightSlot,
  showAgentPortal = false,
  showListProperty = false,
}: SiteHeaderProps) {
  return (
    <header className="site-header-wrap">
      <div className="site-header">
        <Link href="/" className="brand-mark" aria-label="Atlas Estate home">
          <span>Architectural</span>
          <span>Curator</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`site-nav-link ${isActiveLink(activePath, link.href) ? "site-nav-link-active" : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="site-header-actions">
          {rightSlot}

          {showAgentPortal && (
            <Link href="/workspace" className="site-action site-action-secondary">
              Agent Portal
            </Link>
          )}

          {showListProperty && (
            <Link href="/auth/register" className="site-action site-action-primary">
              List Property
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
