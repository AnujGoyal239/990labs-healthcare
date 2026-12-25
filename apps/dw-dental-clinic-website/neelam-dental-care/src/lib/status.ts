import type { Status } from "../db/schema.ts";

/** Words the clinic's staff see. */
export const statusLabel: Record<Status, string> = { requested: "Requested", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", no_show: "No-show" };
export const statuses = Object.keys(statusLabel) as Status[];

const allowed: Record<Status, Status[]> = { requested: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled", "no_show"], completed: [], cancelled: [], no_show: [] };
export const canChange = (from: Status, to: Status) => allowed[from].includes(to);
/** Whether someone came can only be known once the appointment has started. */
export const needsStart = (to: Status) => to === "completed" || to === "no_show";
/** Requested and confirmed appointments hold their time. So do past visits. */
export const holdsTime = (s: Status) => s !== "cancelled";
