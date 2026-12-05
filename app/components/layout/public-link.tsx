"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

export function PublicLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const crossesHomepage = (pathname === "/") !== (href.split(/[?#]/, 1)[0] === "/");

  // Leave the homepage's AdSense verification script in its original document.
  return (
    <Link
      {...props}
      href={href}
      prefetch={crossesHomepage ? false : props.prefetch}
      onNavigate={crossesHomepage ? (event) => {
        event.preventDefault();
        window.location.assign(href);
      } : props.onNavigate}
    />
  );
}
