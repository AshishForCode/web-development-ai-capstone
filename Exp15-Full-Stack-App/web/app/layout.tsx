import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/session-provider";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Aster Studio — Create with clarity",
  description: "A welcoming AI workspace for content, conversations, and image ideas."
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
