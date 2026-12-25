import Link from "next/link";
import { categories } from "../../../sites/catalogue";
import type { CategoryId } from "../../../sites/types";
import { countTests } from "@/lib/cart";
import type { SiteView } from "@/lib/site-view";
import { cn } from "@/lib/utils";
import { CategoryArt, categoryColour } from "./category-art";

/** Picture buttons for people who know the concern, not the test name. */
export function CategoryTiles({ view }: { view: SiteView }) {
  return (
    <section className="wrap py-12 md:py-20">
      <h2 className="heading">What would you like to check?</h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {(Object.keys(categories) as CategoryId[]).map((id, i) => (
          <li key={id} className={cn(i === 0 && "col-span-2")}>
            <Link prefetch={false} href={`/tests?type=${id}`} className={cn("group flex h-full overflow-hidden rounded-xl p-4 text-[#1c1c1c] md:p-5", i === 0 ? "min-h-36 items-center justify-between" : "min-h-40 flex-col justify-between")} style={{ background: categoryColour[id].bg }}>
              <CategoryArt id={id} className={cn("transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-105", i === 0 ? "order-2 size-28 md:size-32" : "size-20 self-end")} />
              <span><strong className="block font-display text-xl leading-tight md:text-2xl">{categories[id]}</strong><span className="text-base">{countTests(view.tests.filter((t) => t.category === id).length)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
