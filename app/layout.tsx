import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "./components/providers/theme-provider";
import { site } from "./config/site";
import "./globals.css";

const metaPixelId = "5365704406989354";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: { default: site.name, template: "%s | iUseDaily" },
  description: site.description,
  applicationName: site.name,
  verification: { google: "2S7s1Psyr6WZi_RUPsrL6cpauy6reGIXIlQWwGE_jyE" },
  icons: { icon: { url: "/favicon.png", type: "image/png", sizes: "500x404" } },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={site.language} suppressHydrationWarning>
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6182975591756557"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/next-script-for-ga -- Initialize the supplied data layer before the async tag loads. */}
        <script dangerouslySetInnerHTML={{ __html: `
          (() => {
            window.dataLayer = window.dataLayer || [];
            window.gtag = function gtag() { window.dataLayer.push(arguments); };
            window.gtag('js', new Date());

            const tag = document.createElement('script');
            tag.async = true;
            tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-WDMGSKW9';
            document.head.appendChild(tag);
          })();
        ` }} />
        <script dangerouslySetInnerHTML={{ __html: `
          (function (window, document) {
            if (window.fbq) return;

            const fbq = window.fbq = function () {
              if (fbq.callMethod) {
                fbq.callMethod.apply(fbq, arguments);
              } else {
                fbq.queue.push(arguments);
              }
            };
            if (!window._fbq) window._fbq = fbq;
            fbq.push = fbq;
            fbq.loaded = true;
            fbq.version = '2.0';
            fbq.queue = [];

            const tag = document.createElement('script');
            tag.async = true;
            tag.src = 'https://connect.facebook.net/en_US/fbevents.js';
            document.head.appendChild(tag);
          })(window, document);
          window.fbq('init', '${metaPixelId}');
          window.fbq('track', 'PageView');
        ` }} />
        {process.env.NODE_ENV === "production" && (
          <script dangerouslySetInnerHTML={{ __html: `
            (function (window, document) {
              window.clarity = window.clarity || function () {
                (window.clarity.q = window.clarity.q || []).push(arguments);
              };

              const tag = document.createElement('script');
              tag.async = true;
              tag.src = 'https://www.clarity.ms/tag/znwn25ku0h';
              document.head.appendChild(tag);
            })(window, document);
          ` }} />
        )}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased min-h-screen flex flex-col`}
      >
        <noscript dangerouslySetInnerHTML={{ __html: `<img alt="" height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaPixelId}&amp;ev=PageView&amp;noscript=1">` }} />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
