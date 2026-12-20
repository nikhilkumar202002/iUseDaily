import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AnalyticsBootstrap } from "./components/layout/analytics-bootstrap";
import { AnalyticsTagManager } from "./components/layout/analytics-tag-manager";
import { ga4MeasurementId, gtmId, measurementReady } from "./config/analytics";
import { indexableRoutes, previewPaths } from "./config/public-routes";
import { ThemeProvider } from "./components/providers/theme-provider";
import { site } from "./config/site";
import { tools } from "./config/tools";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false,
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: { default: site.title, template: "%s | iUseDaily" },
  description: site.description,
  applicationName: site.name,
  verification: {
    google: "2S7s1Psyr6WZi_RUPsrL6cpauy6reGIXIlQWwGE_jyE",
    other: { "msvalidate.01": "28F047FE5CDFED77C3874CD035C11F49" },
  },
  icons: { icon: { url: "/favicon-small.png", type: "image/png", sizes: "96x77" } },
};

const publicAnalyticsPaths = [...indexableRoutes.map(({ path }) => path), ...previewPaths];
const analyticsTools = Object.fromEntries(tools.map(({ id, name, category, href }) => [href, { id, name, category, href }]));

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={site.language} data-analytics-mode={measurementReady ? "consent-gated" : "paused"} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased min-h-screen flex flex-col`}
      >
        <AnalyticsBootstrap measurementId={ga4MeasurementId} />
        <ThemeProvider>{children}</ThemeProvider>
        <Suspense fallback={null}>
          <AnalyticsTagManager gtmId={gtmId} measurementId={ga4MeasurementId} enabled={measurementReady} publicPaths={publicAnalyticsPaths} toolsByPath={analyticsTools} origin={site.productionOrigin} />
        </Suspense>
      </body>
    </html>
  );
}
