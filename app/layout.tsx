import type { Metadata, Viewport } from "next";
import "./globals.css";
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f2f2f7",
};
export const metadata: Metadata = {
  title: "EverPaw | A lifetime of better care.",
  applicationName: "EverPaw",
  appleWebApp: { capable: true, title: "EverPaw", statusBarStyle: "default" },
  description:
    "EverPaw brings your pet’s records, care, appointments, providers, insurance, costs and life history together in one connected place.",
  openGraph: {
    title: "EverPaw | A lifetime of better care.",
    description:
      "EverPaw brings your pet’s records, care, appointments, providers, insurance, costs and life history together in one connected place.",
    siteName: "EverPaw",
  },
  twitter: {
    card: "summary",
    title: "EverPaw | A lifetime of better care.",
    description: "Your pet’s health, identity and care in one place.",
  },
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
