import { robotsFile } from "@990labs/core/server/public-files";
import { siteById } from "../../../../sites";

export const GET = async (_req: Request, { params }: { params: Promise<{ site: string }> }) => robotsFile(siteById((await params).site));
