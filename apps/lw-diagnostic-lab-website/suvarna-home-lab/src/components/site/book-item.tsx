"use client";
import { useRouter } from "next/navigation";
import { rupees } from "@990labs/core/lib/money";
import { sameItem } from "@/lib/cart";
import { Button } from "@990labs/core/ui/button";
import { useCart } from "./provider";

/** Price with one clear next step. */
export function BookItem({ type, id, price }: { type: "test" | "package"; id: string; price: number }) {
  const router = useRouter();
  const { items, add, remove } = useCart();
  const item = { type, id };
  const on = items.some((i) => sameItem(i, item));
  return (
    <div className="flex flex-col gap-3">
      <p className="num text-4xl leading-none font-bold">{rupees(price)}</p>
      <p className="text-base text-muted-foreground">Pay at collection or at the lab.</p>
      <Button onClick={() => { add(item); router.push("/book"); }}>{on ? "Continue booking" : "Book this test"}</Button>
      <Button variant="outline" onClick={() => (on ? remove(item) : add(item))}>{on ? "Remove from booking" : "Add and keep looking"}</Button>
    </div>
  );
}
