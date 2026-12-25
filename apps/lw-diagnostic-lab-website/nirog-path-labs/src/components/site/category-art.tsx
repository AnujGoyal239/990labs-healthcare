import type { CategoryId } from "../../../sites/types";

/** Background and ink for each type of test. These stay the same for every brand. */
export const categoryColour: Record<CategoryId, { bg: string; main: string; dark: string }> = {
  blood: { bg: "#fde0de", main: "#d8434b", dark: "#9c1f2b" },
  diabetes: { bg: "#dcebf8", main: "#6aa6d8", dark: "#2b628f" },
  thyroid: { bg: "#e9e0f8", main: "#9a7bd0", dark: "#5e3f99" },
  liver: { bg: "#f9dfd0", main: "#c4633f", dark: "#863719" },
  kidney: { bg: "#f8dbe7", main: "#cf5f8d", dark: "#8f2c57" },
  vitamins: { bg: "#ffedb8", main: "#f0ac1c", dark: "#a86c00" },
  urine: { bg: "#e3efcf", main: "#e9c546", dark: "#5f7d28" },
};

const art: Record<CategoryId, (c: { main: string; dark: string }) => React.ReactNode> = {
  blood: (c) => <><path d="M32 7C32 7 14 28 14 40a18 18 0 0 0 36 0C50 28 32 7 32 7Z" fill={c.main} /><path d="M22 40a10 10 0 0 0 9 10" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".75" /><circle cx="48" cy="17" r="4.5" fill={c.dark} /></>,
  diabetes: (c) => <><path d="M12 27 32 17l20 10-20 10Z" fill="#fff" /><path d="M12 27v18l20 10V37Z" fill={c.main} /><path d="M52 27v18L32 55V37Z" fill={c.dark} /><path d="m45 7 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill={c.dark} /></>,
  thyroid: (c) => <><path d="M29 33c-1-12-7-22-13-22-7 0-8 12-5 24 2 9 6 15 11 15 5 0 7-6 7-17Z" fill={c.main} /><path d="M35 33c1-12 7-22 13-22 7 0 8 12 5 24-2 9-6 15-11 15-5 0-7-6-7-17Z" fill={c.main} /><rect x="26" y="29" width="12" height="11" rx="5" fill={c.dark} /><path d="M18 20c-2 4-2 10-1 14M46 20c2 4 2 10 1 14" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".6" /></>,
  liver: (c) => <><path d="M7 28c0-9 9-14 24-14 14 0 26 3 26 9 0 7-12 9-17 15-5 7-9 13-18 13C12 51 7 40 7 28Z" fill={c.main} /><path d="M35 15c-2 8-3 15-1 25" stroke={c.dark} strokeWidth="3.5" strokeLinecap="round" fill="none" /><path d="M14 28c1-4 5-6 9-7" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity=".65" /></>,
  kidney: (c) => <><path d="M24 12C13 11 7 21 8 33c1 11 7 18 14 17 6-1 7-6 4-11-2-4-2-7 0-11 4-7 5-15-2-16Z" fill={c.main} /><path d="M40 12c11-1 17 9 16 21-1 11-7 18-14 17-6-1-7-6-4-11 2-4 2-7 0-11-4-7-5-15 2-16Z" fill={c.main} /><path d="M25 33c5 1 6 6 6 21M39 33c-5 1-6 6-6 21" stroke={c.dark} strokeWidth="3.5" strokeLinecap="round" fill="none" /></>,
  vitamins: (c) => <><circle cx="32" cy="32" r="13" fill={c.main} /><path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.600l5 5M45.4 45.400l5 5M50.4 13.600l-5 5M18.6 45.400l-5 5" stroke={c.dark} strokeWidth="4.5" strokeLinecap="round" /><path d="M25 31a7 7 0 0 1 6-6" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity=".8" /></>,
  urine: (c) => <><path d="M15 20h34l-3 32a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4Z" fill="#fff" /><path d="M16.6 34h30.800l-1.7 18a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4Z" fill={c.main} /><rect x="11" y="11" width="42" height="11" rx="4" fill={c.dark} /></>,
};

export function CategoryArt({ id, className }: { id: CategoryId; className?: string }) {
  const c = categoryColour[id];
  return <svg aria-hidden viewBox="0 0 64 64" className={className}>{art[id](c)}</svg>;
}
