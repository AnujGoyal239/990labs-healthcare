import { redirect } from "next/navigation";
import { StaffPage } from "@990labs/core/admin/staff-page";
import { listStaff } from "@990labs/core/server/auth";
import { getDb } from "@/db/client";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  return <StaffPage staff={await listStaff(await getDb(), admin.siteId)} admin={admin} records="appointments" />;
}
