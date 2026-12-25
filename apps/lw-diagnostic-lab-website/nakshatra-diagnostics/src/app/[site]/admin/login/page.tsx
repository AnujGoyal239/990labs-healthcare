import { notFound, redirect } from "next/navigation";
import { LoginPage } from "@990labs/core/admin/login-page";
import { siteById } from "../../../../../sites";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  if (await currentAdmin(site.id)) redirect("/admin");
  return <LoginPage site={site} />;
}
