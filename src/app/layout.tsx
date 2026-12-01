import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DojoDesk", template: "%s · DojoDesk" },
  description: "Studio management for martial arts, dance and class-based studios.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
