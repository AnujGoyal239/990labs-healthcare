import { redirect } from "next/navigation";
import { BookingBoard } from "@/components/admin/board";
import { PageHead } from "@990labs/core/admin/parts";
import { getDb } from "@/db/client";
import { filterSchema, listBookings, noFilter } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ status?: string }> }) {
  // Checked on every page: a layout check alone does not protect a page's data.
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  const filter = filterSchema.catch(noFilter).parse({ status: (await searchParams).status });
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="Bookings">Search by name, phone or booking ID. New bookings appear by themselves.</PageHead>
      <BookingBoard first={await listBookings(await getDb(), admin.siteId, filter)} status={filter.status} />
    </div>
  );
}
