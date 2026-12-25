import type { Status } from "../db/schema.ts";

/** Words the lab's staff see. */
export const statusLabel: Record<Status, string> = { new: "New", confirmed: "Confirmed", collected: "Sample collected", ready: "Report ready", cancelled: "Cancelled" };

const allowed: Record<Status, Status[]> = { new: ["confirmed", "cancelled"], confirmed: ["collected", "cancelled"], collected: ["ready"], ready: [], cancelled: [] };
export const canChange = (from: Status, to: Status) => allowed[from].includes(to);

/** The usual next step, with button words that say what will happen. */
export const nextStep: Partial<Record<Status, { to: Status; label: string; short: string }>> = {
  new: { to: "confirmed", label: "Confirm booking", short: "Confirm" },
  confirmed: { to: "collected", label: "Mark sample collected", short: "Mark collected" },
  collected: { to: "ready", label: "Mark report ready", short: "Mark ready" },
};
