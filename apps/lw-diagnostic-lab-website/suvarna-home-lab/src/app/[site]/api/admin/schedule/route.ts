import { z } from "zod";
import { json, readJson } from "@990labs/core/server/request";
import { setClosed } from "@/server/portal";
import { staffOnly } from "@/server/session";

const input = z.object({ day: z.iso.date(), id: z.string().max(120), closed: z.boolean() });

export const POST = staffOnly(async ({ req, db, site }) => {
  const p = input.safeParse(await readJson(req));
  if (!p.success) return json({ message: "Choose a time and try again." }, 400);
  return (await setClosed(db, site, p.data.day, p.data.id, p.data.closed)) ? json({ ok: true }) : json({ message: "This time cannot be changed. It may be over." }, 409);
});
