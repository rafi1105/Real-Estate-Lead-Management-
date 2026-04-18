import Link from "next/link";

const navLinks = [
  { href: "/listings", label: "Search Listings" },
  { href: "/workspace", label: "Workspace" },
  { href: "/auth/login", label: "Login" },
  { href: "/auth/register", label: "Register" },
];

export function SiteHeader() {
  return (
    <header className="site-header-wrap">
      <div className="site-header">
        <Link href="/" className="brand-mark" aria-label="Atlas Estate home">
          <span className="brand-dot" />
          <span className="font-heading">Atlas Estate Core</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="site-nav-link">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
