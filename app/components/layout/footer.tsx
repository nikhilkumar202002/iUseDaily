import Link from "next/link";
import { publicNavigation } from "@/app/config/public-navigation";
import { categories } from "@/app/config/tools";

const linkClass = "w-fit rounded text-sm text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export function Footer() {
  return (
    <footer className="border-t bg-muted/65">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="iUseDaily home" className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-[#2563eb] text-lg font-black text-white">i</span>
              <span className="text-lg font-semibold tracking-tight">iUse<span className="text-primary dark:text-blue-300">Daily</span></span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">Free online tools for PDFs, images, text, and everyday calculations.</p>
          </div>
          <nav aria-label="Tool categories">
            <h2 className="mb-3 text-sm font-semibold">Tools</h2>
            <ul className="grid gap-2">
              {categories.map(({ id, name }) => <li key={id}><Link className={linkClass}
                href={id === "all" ? "/tools" : `/tools?category=${encodeURIComponent(id)}`}>{name}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Upcoming products">
            <h2 className="mb-3 text-sm font-semibold">Coming soon</h2>
            <ul className="grid gap-2">
              {publicNavigation.filter((item) => "upcoming" in item).map(({ label, href }) =>
                <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Company">
            <h2 className="mb-3 text-sm font-semibold">iUseDaily</h2>
            <ul className="grid gap-2">
              <li><Link href="/about" className={linkClass}>About</Link></li>
              <li><Link href="/contact" className={linkClass}>Contact</Link></li>
              <li><Link href="/privacy" className={linkClass}>Privacy &amp; tool data</Link></li>
            </ul>
          </nav>
        </div>
        <p className="border-t py-4 text-xs text-muted-foreground">© iUseDaily</p>
      </div>
    </footer>
  );
}
