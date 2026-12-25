import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../../sites";
import { catalogue, testIds } from "../../../../../../sites/catalogue";
import { PageHead } from "@990labs/core/admin/parts";
import { PriceLookup } from "@/components/admin/price-lookup";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  if (!siteById(siteId)) notFound();
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="Tests and prices">Answer phone questions quickly: price, preparation and report time.</PageHead>
      <PriceLookup facts={Object.fromEntries(testIds.map((id) => [id, { sample: catalogue[id].sample, preparation: catalogue[id].preparation }]))} />
    </div>
  );
}
