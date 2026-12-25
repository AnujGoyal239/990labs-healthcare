import { sitemapFile } from "@990labs/core/server/public-files";
import { siteById } from "../../../../sites";
import { treatmentIds } from "../../../../sites/treatments";

const paths = ["", "/treatments", "/dentists", "/book", "/clinic", "/contact", "/privacy", "/terms", ...treatmentIds.map((t) => `/treatments/${t}`)];
export const GET = async (_req: Request, { params }: { params: Promise<{ site: string }> }) => sitemapFile(siteById((await params).site), paths);
