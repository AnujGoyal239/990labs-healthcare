import type { CartItem } from "./booking-schema";
import type { SiteView, TestView } from "./site-view";
import type { TubeId } from "../../sites/types";

// Checks if two cart items are the same based on their type and ID.
export const sameItem = (a: CartItem, b: CartItem) => a.type === b.type && a.id === b.id;

// Returns the test IDs for a cart item: if it's a test, returns that test ID; if it's a package, returns all tests in that package.
const testsIn = (view: SiteView, i: CartItem) => (i.type === "test" ? [i.id] : (view.packages.find((p) => p.id === i.id)?.tests ?? []));

/** Adds an item. A package replaces single tests it already includes, so nobody pays twice. */
export function addItem(view: SiteView, items: CartItem[], item: CartItem): { items: CartItem[]; replaced: TestView[]; covered: string | null } {
  if (items.some((i) => sameItem(i, item))) return { items, replaced: [], covered: null };
  if (item.type === "test") {
    const pack = view.packages.find((p) => p.tests.includes(item.id) && items.some((i) => i.type === "package" && i.id === p.id));
    if (pack) return { items, replaced: [], covered: pack.name };
    return { items: [...items, item], replaced: [], covered: null };
  }
  const included = new Set(testsIn(view, item));
  const out = items.filter((i) => i.type === "test" && included.has(i.id));
  return {
    items: [...items.filter((i) => !out.includes(i)), item],
    replaced: view.tests.filter((t) => out.some((o) => o.id === t.id)),
    covered: null,
  };
}

// Creates a summary of the cart including test lines, totals, and fee calculation based on delivery mode.
export function summarise(view: SiteView, items: CartItem[], mode: "home" | "lab" | null) {
  const lines = items.flatMap((i) => {
    const row = i.type === "test" ? view.tests.find((t) => t.id === i.id) : view.packages.find((p) => p.id === i.id);
    return row ? [{ ...i, name: row.name, price: row.price }] : [];
  });
  const ids = new Set(items.flatMap((i) => testsIn(view, i)));
  const tests = view.tests.filter((t) => ids.has(t.id));
  const perTube = {} as Record<TubeId, number>;
  for (const t of tests) perTube[t.tube] = (perTube[t.tube] ?? 0) + 1;
  const subtotal = lines.reduce((n, l) => n + l.price, 0);
  const fee = mode === "home" && lines.length ? view.fee : 0;
  return { lines, tests, perTube, subtotal, fee, total: subtotal + fee, labOnly: tests.filter((t) => !t.homeAllowed) };
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const countTests = (n: number) => plural(n, "test");

/** "2 tubes and 1 urine cup" */
export function countContainers(perTube: Partial<Record<TubeId, number>>): string {
  const blood = Object.keys(perTube).filter((t) => t !== "cup").length;
  return [blood ? plural(blood, "tube") : "", perTube.cup ? "1 urine cup" : ""].filter(Boolean).join(" and ");
}

// Searches for tests matching the query string, ranked by relevance (exact match > contains > other).
export function searchTests(view: SiteView, query: string): TestView[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return view.tests
    .map((t) => {
      const text = [t.name, t.short, ...t.aliases].join(" ").toLowerCase();
      if (!words.every((w) => text.includes(w))) return null;
      return { t, rank: t.name.toLowerCase().startsWith(words[0]!) ? 0 : t.name.toLowerCase().includes(words[0]!) ? 1 : 2 };
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.t);
}
