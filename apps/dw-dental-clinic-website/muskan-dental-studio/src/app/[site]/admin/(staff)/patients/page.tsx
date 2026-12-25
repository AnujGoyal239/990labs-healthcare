import { redirect } from "next/navigation";
import { PageHead } from "@990labs/core/admin/parts";
import { PatientBoard } from "@990labs/core/admin/patient-board";
import { getDb } from "@/db/client";
import { listPatients } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  return <div className="wrap pt-6 pb-14"><PageHead title="Patients">Everyone who has asked for an appointment. This is not a medical record.</PageHead><PatientBoard noun="appointment" first={await listPatients(await getDb(), admin.siteId)} /></div>;
}
