import Image from "next/image";
import Link from "next/link";
import type { SiteConfig } from "../../../sites/types";
import { cn } from "@/lib/utils";
import { groupHours } from "@/lib/hours";
import { ContactLink } from "./contact";
import { MobileMenu } from "./mobile-menu";

export function DemoLabel({ site }: { site: SiteConfig }) {
  if (!site.demo) return null;
  return <p className="bg-foreground px-4 py-1 text-center text-sm text-background">Demo prepared by 990labs</p>;
}

export function Logo({ site }: { site: SiteConfig }) {
  if (site.logo) return <Image src={site.logo.src} alt={site.name} width={site.logo.width} height={site.logo.height} className="h-9 w-auto" />;
  const [first, ...rest] = site.name.split(" ");
  return (
    <span className="flex flex-col font-display leading-none font-bold text-brand-text">
      <span className="text-[1.375rem] tracking-tight">{first}</span>{" "}
      {rest.length > 0 && <span className="mt-0.5 text-[0.9375rem] font-medium text-foreground">{rest.join(" ")}</span>}
    </span>
  );
}

const nav = [["Tests", "/tests"], ["Packages", "/packages"], ["Reports", "/reports"], ["About", "/about"], ["Contact", "/contact"]] as const;

export function Header({ site, booking = false }: { site: SiteConfig; booking?: boolean }) {
  return (
    <header className="border-b bg-surface">
      <div className="wrap flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 min-w-0 items-center"><Logo site={site} /><span className="sr-only">, home</span></Link>
        {!booking && (
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {nav.map(([label, href]) => (
                <li key={href}><Link prefetch={false} href={href} className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-tint">{label}</Link></li>
              ))}
            </ul>
          </nav>
        )}
        {!booking && <MobileMenu links={nav} />}
        <div className={cn("flex gap-1", !booking && "max-md:hidden")}>
          <ContactLink kind="call" className="flex min-h-11 items-center gap-1.5 rounded-md px-2.5 font-medium text-brand-text hover:bg-tint [&_svg]:size-5" />
          <ContactLink kind="whatsapp" className="flex min-h-11 items-center gap-1.5 rounded-md px-2.5 font-medium text-brand-text hover:bg-tint [&_svg]:size-5" />
        </div>
      </div>
    </header>
  );
}

export function Footer({ site }: { site: SiteConfig }) {
  return (
    <footer className="border-t bg-surface pt-10 pb-28 md:pb-10">
      <div className="wrap grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo site={site} />
          <address className="not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
        </div>
        <div>
          <h2 className="font-bold">Lab hours</h2>
          <dl className="mt-2">
            {groupHours(site.hours).map((g) => <div key={g.days} className="flex flex-wrap gap-x-2"><dt>{g.days}:</dt><dd className="num">{g.time}</dd></div>)}
          </dl>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 md:grid-cols-1">
            {[...nav, ["Privacy", "/privacy"] as const, ["Terms", "/terms"] as const].map(([label, href]) => (
              <li key={href}><Link prefetch={false} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      {site.demo && <p className="wrap mt-8 text-base text-muted-foreground">Demo prepared by 990labs. {site.name} is a fictional lab. The prices and photos are examples.</p>}
    </footer>
  );
}
