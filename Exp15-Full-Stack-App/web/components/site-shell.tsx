"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session-provider";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" }
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const privateRoute = ["/dashboard", "/studio", "/helpdesk", "/images", "/admin"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  return (
    <div className="site-frame">
      {!privateRoute && (
        <header className="public-header">
          <Link className="brand" href="/" aria-label="Aster Studio home">
            <span className="brand-mark">a</span>
            <span>Aster<span className="brand-light">Studio</span></span>
          </Link>
          <button className="menu-toggle" type="button" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
          <nav className={`public-nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
            {publicLinks.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            {!user && <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>}
            <Link className="nav-cta" href={user ? "/dashboard" : "/register"} onClick={() => setOpen(false)}>
              {user ? "Open workspace" : "Create account"} <span aria-hidden="true">↗</span>
            </Link>
          </nav>
        </header>
      )}
      <main className={privateRoute ? "page-main is-private" : "page-main"}>{children}</main>
      <footer className="site-footer">
        <Link className="brand footer-brand" href="/">
          <span className="brand-mark">a</span><span>Aster<span className="brand-light">Studio</span></span>
        </Link>
        <p>Thoughtful tools for your next bright idea.</p>
        <span>© {new Date().getFullYear()} Ashish Sharma · Jaipur · <a href="mailto:ashish.23bcon1755@jecrcu.edu.in">Email</a></span>
      </footer>
    </div>
  );
}
