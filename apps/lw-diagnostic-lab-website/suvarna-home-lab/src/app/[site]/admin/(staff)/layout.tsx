import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../sites";
import { LogoutButton } from "@/components/admin/logout-button";
import { AdminMenu, PhoneNav, SideNav } from "@/components/admin/nav";
import { DemoLabel } from "@/components/site/chrome";
import { currentAdmin } from "@/server/session";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const admin = await currentAdmin(site.id);
  if (!admin) redirect("/admin/login");
  return (
    <>
      <DemoLabel site={site} />
      <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
        <aside className="bg-primary text-primary-foreground max-lg:hidden print:hidden">
          <div className="sticky top-0 flex h-dvh flex-col gap-6 overflow-y-auto p-4">
            <p className="px-2 pt-2 font-display text-xl leading-tight font-bold">{site.name}</p>
            <SideNav />
            <div className="mt-auto flex flex-col">
              <Link href="/" className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-primary-hover">Open the website</Link>
              <LogoutButton side />
              <p className="px-3 pt-2 text-sm break-all">{admin.email}</p>
            </div>
          </div>
        </aside>
        <div className="min-w-0 max-lg:pb-20">
          <header className="flex min-h-14 items-center justify-between gap-2 border-b bg-surface px-4 lg:hidden print:hidden">
            <Link href="/admin" className="flex min-h-11 min-w-0 flex-1 items-center font-display font-bold text-brand-text"><span className="truncate">{site.name}</span></Link>
            <LogoutButton /><AdminMenu />
          </header>
          <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        </div>
      </div>
      <PhoneNav />
    </>
  );
}
