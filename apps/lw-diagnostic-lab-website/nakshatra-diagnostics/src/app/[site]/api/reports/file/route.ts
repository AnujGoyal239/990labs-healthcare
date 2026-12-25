import { json, siteFrom } from "@/server/request";
import { reportLinkValid, sampleReport } from "@/server/report";

export async function GET(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = await siteFrom(params);
  const q = new URL(req.url).searchParams;
  if (!site?.demo || !reportLinkValid(site.id, q.get("until") ?? "", q.get("key") ?? ""))
    return json({ message: "This link has expired. Open the Reports page again." }, 404);
  return new Response(Buffer.from(await sampleReport(site)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="sample-report.pdf"', "Cache-Control": "private, no-store" },
  });
}
