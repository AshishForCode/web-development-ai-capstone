import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/session-provider";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Aster Studio — Ashish Sharma",
  description: "Ashish Sharma's full-stack AI workspace for content, conversations, and image ideas.",
  authors: [{ name: "Ashish Sharma", url: "https://github.com/AshishForCode" }]
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <SiteShell>{children}</SiteShell>
        </SessionProvider>
      </body>
    </html>
  );
}
