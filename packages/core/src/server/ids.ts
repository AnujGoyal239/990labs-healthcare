import { randomInt } from "node:crypto";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Easy to read out on the phone: no 0, 1, I, L or O. */
export const readableId = (prefix: string) => `${prefix}-` + Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

/** The broken unique rule's name, or null for any other error. */
export const uniqueError = (e: unknown): string | null => {
  for (let x = e as { code?: string; constraint?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x)
    if (x.code === "23505") return x.constraint ?? "";
  return null;
};
