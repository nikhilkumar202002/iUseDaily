export const publicNavigation = [
  { href: "/", label: "Home" },
  { href: "/tools", label: "All Tools" },
  { href: "/organizer", label: "Organizer", upcoming: true },
  { href: "/ai-assistant", label: "AI Assistant", upcoming: true },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const satisfies ReadonlyArray<{ href: string; label: string; upcoming?: boolean }>;
