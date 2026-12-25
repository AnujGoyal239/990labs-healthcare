"use client";
import Link from "next/link";
import { countTests } from "@/lib/cart";
import { buttonVariants } from "@990labs/core/ui/button";
import { ContactLink } from "./contact";
import { useCart } from "./provider";

const side = "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-[0.9375rem] leading-none font-bold text-brand-text active:bg-tint [&_svg]:size-5";

export function BottomBar() {
  const { tests } = useCart();
  return (
    <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="grid grid-cols-[1.7fr_1fr_1fr] gap-2">
        <Link href="/book" className={buttonVariants()}>{tests.length ? `Book ${countTests(tests.length)}` : "Book"}</Link>
        <ContactLink kind="call" className={side} />
        <ContactLink kind="whatsapp" className={side} />
      </div>
    </nav>
  );
}
