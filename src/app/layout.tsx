import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { AppProviders } from "@/lib/store";

const basePath = process.env.PAGES_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: {
    default: "Keuangan Alfi — Laporan Keuangan Pribadi",
    template: "%s · Keuangan Alfi",
  },
  description:
    "Catatan keuangan pribadi Alfi — input alur dana, penggunaan dana, rencana pembelian, wishlist, dana tabungan, dan rekap laporan.",
  applicationName: "Keuangan Alfi",
  icons: {
    icon: `${basePath}/icon.png`,
    apple: `${basePath}/apple-icon.png`,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a100d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="min-h-full antialiased">
      <body className="min-h-dvh font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
