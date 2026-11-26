"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/session-provider";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: "⌂" },
  { href: "/studio", label: "Content studio", icon: "✎" },
  { href: "/helpdesk", label: "Helpdesk chat", icon: "◌" },
  { href: "/images", label: "Image studio", icon: "▧" }
];

export function PrivateShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useSession();
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">a</span><span>Aster<span className="brand-light">Studio</span></span>
        </Link>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="workspace-nav" aria-label="Workspace navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
            </Link>
          ))}
          {user?.role === "admin" && (
            <Link href="/admin/students" className={pathname.startsWith("/admin") ? "active" : ""}>
              <span className="nav-icon" aria-hidden="true">♙</span>Students
            </Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-chip">
            <span className="avatar">{user?.name.slice(0, 1).toUpperCase()}</span>
            <span className="user-chip-copy"><strong>{user?.name}</strong><small>{user?.role === "admin" ? "Administrator" : "Member"}</small></span>
          </div>
          <button className="sidebar-logout" type="button" onClick={logout}>↪ <span>Log out</span></button>
        </div>
      </aside>
      <section className="workspace-content">
        <div className="workspace-mobilebar">
          <div className="mobilebar-top">
            <Link className="brand" href="/dashboard"><span className="brand-mark">a</span>Aster<span className="brand-light">Studio</span></Link>
            <button className="mobile-logout" type="button" onClick={logout}>Log out</button>
          </div>
          <nav className="mobile-workspace-nav" aria-label="Workspace navigation">
            {navigation.map((item) => <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>{item.label}</Link>)}
            {user?.role === "admin" && <Link href="/admin/students" className={pathname.startsWith("/admin") ? "active" : ""}>Students</Link>}
          </nav>
        </div>
        {children}
      </section>
    </div>
  );
}
