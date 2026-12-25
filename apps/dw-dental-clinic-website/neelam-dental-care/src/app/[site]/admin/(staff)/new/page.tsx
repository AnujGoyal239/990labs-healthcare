import { redirect } from "next/navigation";
import { PageHead } from "@990labs/core/admin/parts";
import { NewBooking } from "@/components/admin/new-booking";
import { getDb } from "@/db/client";
import { patientDetail } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ for?: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  const again = (await searchParams).for;
  const p = again ? await patientDetail(await getDb(), admin.siteId, again) : null;
  return <div className="wrap pt-6 pb-14"><PageHead title="New booking">For a patient on the phone or at the desk. It is saved as confirmed.</PageHead><NewBooking patient={p ? { name: p.name, mobile: p.mobile, age: p.under18 ? "under18" : "adult", guardian: p.guardian ?? "" } : undefined} /></div>;
}
