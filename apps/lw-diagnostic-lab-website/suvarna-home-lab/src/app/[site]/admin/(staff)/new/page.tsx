import { redirect } from "next/navigation";
import { NewBooking } from "@/components/admin/new-booking";
import { PageHead } from "@990labs/core/admin/parts";
import { getDb } from "@/db/client";
import { patientDetail } from "@/server/portal";
import { currentAdmin } from "@/server/session";

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ for?: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  const again = (await searchParams).for;
  const p = again ? await patientDetail(await getDb(), admin.siteId, again) : null;
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="New booking">For a patient on the phone or at the desk.</PageHead>
      <NewBooking patient={p ? { name: p.name, age: String(p.age), mobile: p.mobile, address: p.address?.address ?? "", pin: p.address?.pin ?? "" } : undefined} />
    </div>
  );
}
