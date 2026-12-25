"use client";
import { ChevronRight, Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

/** Opens from the bottom, where a thumb can reach every link. */
export function MobileMenu({ links, className = "md:hidden" }: { links: readonly (readonly [string, string])[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger className={cn("flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-bold text-brand-text active:bg-tint", className)}><Menu aria-hidden className="size-5" />Menu</DrawerTrigger>
      <DrawerContent>
        <div className="overflow-y-auto p-4 pb-6">
          <DrawerTitle className="sr-only">Menu</DrawerTitle>
          <nav aria-label="Main">
            <ul>{links.map(([label, href]) => (
              <li key={href} className="border-b"><a href={href} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setOpen(false); router.push(href); }} className="flex min-h-14 items-center justify-between text-xl font-bold active:bg-tint">{label}<ChevronRight aria-hidden className="size-5 text-muted-foreground" /></a></li>
            ))}</ul>
          </nav>
          <DrawerClose className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}>Close menu</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
