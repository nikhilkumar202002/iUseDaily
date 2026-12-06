
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";
import { darkModeEnabled } from "@/app/config/release";

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={darkModeEnabled ? "system" : "light"}
      enableSystem={darkModeEnabled}
      forcedTheme={darkModeEnabled ? undefined : "light"}
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
