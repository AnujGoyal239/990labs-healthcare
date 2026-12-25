import Image from "next/image";
import type { BaseSite } from "../lib/site";

export function DemoLabel({ site }: { site: BaseSite }) {
  if (!site.demo) return null;
  return <p className="bg-foreground px-4 py-1 text-center text-sm text-background">Demo prepared by 990labs</p>;
}

export function Logo({ site }: { site: BaseSite }) {
  if (site.logo) return <Image src={site.logo.src} alt={site.name} width={site.logo.width} height={site.logo.height} className="h-9 w-auto" />;
  const [first, ...rest] = site.name.split(" ");
  return (
    <span className="flex flex-col font-display leading-none font-bold text-brand-text">
      <span className="text-[1.375rem] tracking-tight">{first}</span>{" "}
      {rest.length > 0 && <span className="mt-0.5 text-[0.9375rem] font-medium text-foreground">{rest.join(" ")}</span>}
    </span>
  );
}
