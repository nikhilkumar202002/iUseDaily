import { AnalyticsTagManager } from "./analytics-consent";
import { Footer } from "./footer";
import { Header } from "./header";

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:rounded-lg focus:bg-[#2563eb] focus:px-4 focus:py-3 focus:text-white">
        Skip to content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">{children}</main>
      <Footer />
      <AnalyticsTagManager />
    </>
  );
}
