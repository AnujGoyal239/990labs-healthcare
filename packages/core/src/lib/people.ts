/** A patient is one name with one mobile number, because families often share a phone. */
export const personKey = (p: { name: string; mobile: string }) => `${p.mobile}\n${p.name.trim().toLowerCase()}`;

/** Groups visits by patient. Give the newest visit first. */
export function groupPeople<T extends { name: string; mobile: string }>(rows: T[], q = "") {
  const people = new Map<string, { latest: T; visits: T[] }>();
  for (const r of rows) {
    const p = people.get(personKey(r));
    if (p) p.visits.push(r); else people.set(personKey(r), { latest: r, visits: [r] });
  }
  const text = q.trim().toLowerCase();
  const digits = phoneDigits(text);
  return [...people.values()].filter(({ latest: p }) => !text || p.name.toLowerCase().includes(text) || (digits !== null && p.mobile.includes(digits)));
}

/** The digits of a searched phone number, or null when the text is not one. */
export const phoneDigits = (q: string): string | null => {
  const d = q.replace(/[\s-]/g, "").replace(/^\+91/, "");
  return /^\d{3,}$/.test(d) ? d : null;
};
/** Text for a "contains" search. Signs with a special meaning in SQL are treated as plain text. */
export const likeText = (v: string) => `%${v.replace(/[\\%_]/g, "\\$&")}%`;
