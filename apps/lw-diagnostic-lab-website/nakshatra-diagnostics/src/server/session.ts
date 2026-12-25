import { createSession } from "@990labs/core/server/session";
import { getDb } from "@/db/client";
import { brand, siteById } from "../../sites/index.ts";

export const { currentAdmin, staffOnly, loginRoute, logoutRoute, staffRoute } = createSession({ app: "lw", brand, siteById, getDb });
