"use client";
import { CalendarDays, ChartColumn, FlaskConical, LayoutDashboard, List, Plus, UserCog, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileMenu } from "@/components/site/mobile-menu";
import { useSite } from "@/components/site/provider";
import { cn } from "@/lib/utils";

const links: [label: string, href: string, icon: LucideIcon][] = [
  ["Today", "/admin", LayoutDashboard], ["Bookings", "/admin/bookings", List], ["Schedule", "/admin/schedule", CalendarDays], ["Patients", "/admin/patients", Users],
  ["Tests and prices", "/admin/tests", FlaskConical], ["Insights", "/admin/insights", ChartColumn], ["Staff", "/admin/staff", UserCog],
];

function useCurrent() {
  const { id } = useSite();
  // The server sees the internal path, which starts with the lab's id.
  const path = usePathname().replace(new RegExp(`^/${id}(?=/admin)`), "");
  return (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(href + "/"));
}

export function SideNav() {
  const current = useCurrent();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      <Link href="/admin/new" className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-md bg-surface px-4 font-bold text-foreground hover:bg-tint-strong"><Plus aria-hidden className="size-5" />New booking</Link>
      {links.map(([label, href, Icon]) => <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 font-medium", current(href) ? "bg-foreground font-bold text-background" : "hover:bg-primary-hover")}><Icon aria-hidden className="size-5 shrink-0" />{label}</Link>)}
    </nav>
  );
}

/** On phones, daily work stays under the thumb. The rest is in the menu. */
export function PhoneNav() {
  const current = useCurrent();
  const main = [links[0]!, links[1]!, ["New", "/admin/new", Plus] as (typeof links)[number], links[2]!, links[3]!];
  return (
    <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      {main.map(([label, href, Icon]) => <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium", current(href) ? "bg-tint-strong font-bold" : "text-brand-text")}><Icon aria-hidden className="size-6" />{label}</Link>)}
    </nav>
  );
}

export const AdminMenu = () => <MobileMenu className="lg:hidden" links={[...links.map(([l, h]) => [l, h] as const), ["New booking", "/admin/new"], ["Open the website", "/"]]} />;
