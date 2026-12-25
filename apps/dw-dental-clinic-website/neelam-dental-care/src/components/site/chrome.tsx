import Link from "next/link";
import { cn } from "cn";
import { groupHours } from "@990labs/core/lib/hours";
import { Logo } from "@990labs/core/site/brand";
import { MobileMenu } from "@990labs/core/site/mobile-menu";
import { buttonVariants } from "@990labs/core/ui/button";
import type { SiteConfig } from "../../../sites/types";
import { BookLink } from "./book-link";
import { ContactLink } from "./contact";

const nav = [["Treatments", "/treatments"], ["Dentists", "/dentists"], ["The clinic", "/clinic"], ["Contact", "/contact"]] as const;
const contact = "flex min-h-11 items-center gap-1.5 rounded-md px-2.5 font-medium text-brand-text hover:bg-tint [&_svg]:size-5";

export function Header({ site, booking = false }: { site: SiteConfig; booking?: boolean }) {
  return (
    <header className="bg-surface">
      <div className="wrap flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 min-w-0 items-center"><Logo site={site} /><span className="sr-only">, home</span></Link>
        {!booking && <nav aria-label="Main" className="hidden md:block"><ul className="flex items-center gap-1">{nav.map(([label, href]) => <li key={href}><Link prefetch={false} href={href} className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-tint">{label}</Link></li>)}</ul></nav>}
        {!booking && <MobileMenu links={nav} />}
        <div className={cn("flex items-center gap-1", !booking && "max-md:hidden")}>
          <ContactLink kind="call" className={contact} /><ContactLink kind="whatsapp" className={contact} />
          {!booking && <BookLink className={buttonVariants({ size: "sm", className: "ml-2" })}>Book a visit</BookLink>}
        </div>
      </div>
    </header>
  );
}

export function Footer({ site }: { site: SiteConfig }) {
  return (
    <footer className="bg-tint pt-10 pb-28 md:pb-10">
      <div className="wrap grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3"><Logo site={site} /><address className="not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address></div>
        <div><h2 className="font-bold">Clinic hours</h2><dl className="mt-2">{groupHours(site.hours).map((g) => <div key={g.days} className="flex flex-wrap gap-x-2"><dt>{g.days}:</dt><dd className="num">{g.time}</dd></div>)}</dl></div>
        <nav aria-label="Footer"><ul className="grid grid-cols-2 md:grid-cols-1">{[...nav, ["Privacy", "/privacy"] as const, ["Terms", "/terms"] as const].map(([label, href]) => <li key={href}><Link prefetch={false} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{label}</Link></li>)}</ul></nav>
      </div>
      {site.demo && <p className="wrap mt-8 text-base text-muted-foreground">Demo prepared by 990labs. {site.name} is a fictional clinic. Its dentists, prices and times are examples.</p>}
    </footer>
  );
}

const side = "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-[0.9375rem] leading-none font-bold text-brand-text active:bg-tint [&_svg]:size-5";
export const BottomBar = () => (
  <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
    <div className="grid grid-cols-[1.7fr_1fr_1fr] gap-2"><BookLink className={buttonVariants()}>Book</BookLink><ContactLink kind="call" className={side} /><ContactLink kind="whatsapp" className={side} /></div>
  </nav>
);
