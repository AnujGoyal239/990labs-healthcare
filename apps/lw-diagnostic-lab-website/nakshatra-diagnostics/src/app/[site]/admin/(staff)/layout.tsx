import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../sites";
import { LogoutButton } from "@/components/admin/logout-button";
import { DemoLabel } from "@/components/site/chrome";
import { currentAdmin } from "@/server/session";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  if (!(await currentAdmin(site.id))) redirect("/admin/login");
  return (
    <>
      <DemoLabel site={site} />
      <header className="border-b bg-surface">
        <div className="wrap flex min-h-14 items-center justify-between gap-3">
          <Link href="/admin" className="flex min-h-11 min-w-0 items-center font-display font-bold text-brand-text"><span className="truncate">{site.name}</span><span className="ml-2 shrink-0 font-medium text-foreground">bookings</span></Link>
          <LogoutButton />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
    </>
  );
}
