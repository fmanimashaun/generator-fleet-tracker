import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Generator Fleet Tracker",
  description: "Run hours, servicing and faults for every generator.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
