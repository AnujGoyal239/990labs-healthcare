import { sitemapFile } from "@990labs/core/server/public-files";
import { siteById } from "../../../../sites";
import { testIds } from "../../../../sites/catalogue";

const paths = ["", "/tests", "/packages", "/book", "/reports", "/about", "/contact", "/privacy", "/terms", ...testIds.map((t) => `/tests/${t}`)];
export const GET = async (_req: Request, { params }: { params: Promise<{ site: string }> }) => sitemapFile(siteById((await params).site), paths);
