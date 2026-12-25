"use client";
import { Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { MobileMenu } from "../site/mobile-menu";
import { LogoutButton } from "./logout-button";

export type AdminLink = [label: string, href: string, icon: LucideIcon];

/** The frame around every admin page: a side menu on computers, a bar under the thumb on phones. The first four links go in the bar. */
export function AdminShell({ siteId, name, email, links, add, children }: { siteId: string; name: string; email: string; links: AdminLink[]; add: string; children: React.ReactNode }) {
  // The server sees the internal path, which starts with the site's id.
  const path = usePathname().replace(new RegExp(`^/${siteId}(?=/admin)`), "");
  const current = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(href + "/"));
  const bar: AdminLink[] = [links[0]!, links[1]!, ["New", "/admin/new", Plus], links[2]!, links[3]!];
  return (
    <>
      <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
        <aside className="bg-primary text-primary-foreground max-lg:hidden print:hidden">
          <div className="sticky top-0 flex h-dvh flex-col gap-6 overflow-y-auto p-4">
            <p className="px-2 pt-2 font-display text-xl leading-tight font-bold">{name}</p>
            <nav aria-label="Admin" className="flex flex-col gap-1">
              <Link href="/admin/new" className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-md bg-surface px-4 font-bold text-foreground hover:bg-tint-strong"><Plus aria-hidden className="size-5" />{add}</Link>
              {links.map(([label, href, Icon]) => <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 font-medium", current(href) ? "bg-foreground font-bold text-background" : "hover:bg-primary-hover")}><Icon aria-hidden className="size-5 shrink-0" />{label}</Link>)}
            </nav>
            <div className="mt-auto flex flex-col">
              <Link href="/" className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-primary-hover">Open the website</Link>
              <LogoutButton side />
              <p className="px-3 pt-2 text-sm break-all">{email}</p>
            </div>
          </div>
        </aside>
        <div className="min-w-0 max-lg:pb-20">
          <header className="flex min-h-14 items-center justify-between gap-2 border-b bg-surface px-4 lg:hidden print:hidden">
            <Link href="/admin" className="flex min-h-11 min-w-0 flex-1 items-center font-display font-bold text-brand-text"><span className="truncate">{name}</span></Link>
            <LogoutButton /><MobileMenu className="lg:hidden" links={[...links.map(([l, h]) => [l, h] as const), [add, "/admin/new"], ["Open the website", "/"]]} />
          </header>
          <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        </div>
      </div>
      <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {bar.map(([label, href, Icon]) => <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className={cn("flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-sm font-medium", current(href) ? "bg-tint-strong font-bold" : "text-brand-text")}><Icon aria-hidden className="size-6" />{label}</Link>)}
      </nav>
    </>
  );
}
