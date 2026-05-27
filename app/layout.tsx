import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TUM Blockchain Conference 26 — Attendee Card Generator",
  description: "Generate your personal attendee card for TUM Blockchain Conference + Hackathon 26",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
