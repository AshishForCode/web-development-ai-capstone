"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/components/session-provider";

export function AuthGate({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!loading && adminOnly && user?.role !== "admin") router.replace("/dashboard");
  }, [adminOnly, loading, pathname, router, user]);

  if (loading || !user || (adminOnly && user.role !== "admin")) {
    return <div className="loading-screen" role="status">Opening your workspace…</div>;
  }
  return children;
}
