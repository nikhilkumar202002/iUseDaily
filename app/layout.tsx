import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "./components/providers/theme-provider";
import { site } from "./config/site";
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={site.language} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased min-h-screen flex flex-col`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
