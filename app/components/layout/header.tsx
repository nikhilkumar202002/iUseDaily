"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { PublicLink as Link } from "./public-link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Menu, MoonStar, Search, Sun, X } from "lucide-react";
import { publicNavigation } from "@/app/config/public-navigation";
import { BrandLogo } from "./brand-logo";
import { darkModeEnabled } from "@/app/config/release";

const control =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const subscribeNoop = () => () => {};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  // The theme is only known in the browser; visuals use `dark:` classes so
  // they never flash, and the ARIA state is filled in once mounted.
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!darkModeEnabled) return null;
  const dark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={mounted ? dark : undefined}
      aria-label="Dark theme"
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={`group inline-flex min-h-11 shrink-0 items-center justify-center rounded-full px-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`}
    >
      {/* Track: soft brand tint with a sun in day mode, solid brand colour with a moon at night */}
      <span
        aria-hidden="true"
        className="relative block h-8 w-15 rounded-full bg-primary/12 shadow-[inset_0_1px_3px_rgb(0_0_0/0.12)] ring-1 ring-primary/25 transition-colors duration-300 dark:bg-primary dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.35)] dark:ring-primary"
      >
        <Sun
          strokeWidth={1.75}
          className="absolute top-1/2 left-2 size-4 -translate-y-1/2 text-primary transition-opacity duration-300 dark:opacity-0"
        />
        <MoonStar
          strokeWidth={1.75}
          className="absolute top-1/2 right-2 size-4 -translate-y-1/2 fill-white text-white opacity-0 transition-opacity duration-300 dark:opacity-100"
        />
        {/* Knob: brand colour on the right in day mode, white on the left at night */}
        <span
          className="absolute top-1 left-1 size-6 translate-x-7 rounded-full bg-primary shadow-[0_1px_3px_rgb(0_0_0/0.3)] transition-[translate,background-color] duration-300 ease-out group-active:scale-95 dark:translate-x-0 dark:bg-white"
        />
      </span>
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  const [menuRoute, setMenuRoute] = useState<string>();
  const menuOpen = menuRoute === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);

  function links(mobile: boolean) {
    return publicNavigation.map((item) => {
      const active = pathname === item.href || pathname.startsWith(item.href + "/");
      return (
        <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
          onClick={mobile ? () => setMenuRoute(undefined) : undefined}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary ${mobile ? "justify-between" : ""} ${active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
          {item.label}
        </Link>
      );
    });
  }

  return (
    <header className="sticky top-0 z-50 bg-background"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          setMenuRoute(undefined);
          menuButton.current?.focus();
        }
      }}>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="iUseDaily home" className="flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <BrandLogo alt="iUseDaily" className="w-28 min-[375px]:w-37 sm:w-44" sizes="(max-width: 374px) 112px, (max-width: 639px) 148px, 176px" />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
          {links(false)}
        </nav>
        <div className="flex shrink-0 items-center">
          <Link href="/tools#tool-search" aria-label="Search tools" className={control}><Search className="size-4" aria-hidden="true" /></Link>
          <ThemeToggle />
          <button type="button" ref={menuButton} className={`${control} lg:hidden`} aria-controls="public-navigation"
            aria-expanded={menuOpen} aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuRoute(menuOpen ? undefined : pathname)}>
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav id="public-navigation" aria-label="Mobile navigation" hidden={!menuOpen}
        className="border-t bg-background px-4 py-2 lg:hidden">
        <div className="grid gap-1">{links(true)}</div>
      </nav>
    </header>
  );
}

export default Header;
