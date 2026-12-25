import type { Hours, SiteConfig } from "../../sites/types";
import { formatClock } from "./time";

const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const label = (h: Hours) => (h ? `${formatClock(h.open)} to ${formatClock(h.close)}` : "Closed");

/** Joins days with the same hours: "Monday to Saturday". The week starts on Monday. */
export function groupHours(hours: SiteConfig["hours"]) {
  const out: { from: string; to: string; time: string }[] = [];
  for (const i of [1, 2, 3, 4, 5, 6, 0]) {
    const time = label(hours[i as 0]);
    const last = out.at(-1);
    if (last?.time === time) last.to = names[i]!;
    else out.push({ from: names[i]!, to: names[i]!, time });
  }
  return out.map((g) => ({ days: g.from === g.to ? g.from : `${g.from} to ${g.to}`, time: g.time }));
}
