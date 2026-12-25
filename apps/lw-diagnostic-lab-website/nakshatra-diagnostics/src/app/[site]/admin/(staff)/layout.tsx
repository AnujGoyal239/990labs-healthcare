import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../sites";
import { AdminFrame } from "@/components/admin/nav";
import { DemoLabel } from "@990labs/core/site/brand";
import { currentAdmin } from "@/server/session";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const admin = await currentAdmin(site.id);
  if (!admin) redirect("/admin/login");
  return (
    <>
      <DemoLabel site={site} />
      <AdminFrame name={site.name} siteId={site.id} email={admin.email}>{children}</AdminFrame>
    </>
  );
}
