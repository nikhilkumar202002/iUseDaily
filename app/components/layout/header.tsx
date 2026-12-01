"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { publicNavigation } from "@/app/config/public-navigation";

const control =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  return (
    <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle theme" className={`${control} ${className}`}>
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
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
          {"upcoming" in item && (
            <span className="rounded border border-border bg-surface-blue px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-primary dark:text-blue-300">
              Soon
            </span>
          )}
        </Link>
      );
    });
  }

  return (
    <header className="sticky top-0 z-50 border-b bg-background"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          setMenuRoute(undefined);
          menuButton.current?.focus();
        }
      }}>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="iUseDaily home" className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-[#2563eb] text-lg font-black text-white">i</span>
          <span className="text-lg font-semibold tracking-tight">iUse<span className="text-primary dark:text-blue-300">Daily</span></span>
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
