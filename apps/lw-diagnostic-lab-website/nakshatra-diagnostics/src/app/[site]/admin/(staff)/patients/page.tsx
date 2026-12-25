import { redirect } from "next/navigation";
import { PageHead } from "@/components/admin/parts";
import { PatientBoard } from "@/components/admin/patient-board";
import { getDb } from "@/db/client";
import { listPatients } from "@/server/portal";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="Patients">Everyone who has booked. Open a patient to see past visits.</PageHead>
      <PatientBoard first={await listPatients(await getDb(), admin.siteId)} />
    </div>
  );
}
