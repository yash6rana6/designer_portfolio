import type { Metadata, Viewport } from "next";
import "./globals.css";
import { OWNER } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: `${OWNER.name} — ${OWNER.role}`,
  description: OWNER.tagline,
};

export const viewport: Viewport = {
  themeColor: "#0d0c0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
