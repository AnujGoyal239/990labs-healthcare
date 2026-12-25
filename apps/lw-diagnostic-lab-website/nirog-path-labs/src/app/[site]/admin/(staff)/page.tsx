import { redirect } from "next/navigation";
import { BookingBoard } from "@/components/admin/board";
import { getDb } from "@/db/client";
import { listBookings, noFilter } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  // Checked here too: a layout check alone does not protect a page's data.
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  return <BookingBoard first={await listBookings(await getDb(), admin.siteId, noFilter)} />;
}
