import { redirect } from "next/navigation";
import { PageHead } from "@990labs/core/admin/parts";
import { Board } from "@/components/admin/board";
import { getDb } from "@/db/client";
import { filterSchema, listAppointments } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ status?: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  const f = filterSchema.safeParse({ status: (await searchParams).status });
  const filter = f.success ? f.data : filterSchema.parse({});
  return <div className="wrap pt-6 pb-14"><PageHead title="Bookings">Every request and appointment. This list updates by itself.</PageHead><Board first={await listAppointments(await getDb(), admin.siteId, filter)} status={filter.status} /></div>;
}
