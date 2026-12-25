import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { groupHours } from "@990labs/core/lib/hours";
import type { WeekHours } from "@990labs/core/lib/site";
import { buttonVariants } from "@990labs/core/ui/button";
import type { Dentist } from "../../../sites/types";
import { bookPath } from "@/lib/site-view";
import { DentistArt } from "./scenes";

const Portrait = ({ d, n, className, whole }: { d: Dentist; n: number; className?: string; whole?: boolean }) => d.photo
  ? <Image src={d.photo.src} alt={d.photo.alt} width={d.photo.width} height={d.photo.height} className={cn("object-cover", className)} />
  : <DentistArt n={n} className={className} whole={whole} />;
const DemoTag = () => <span className="inline-block rounded-md bg-foreground px-2 py-0.5 text-[0.9375rem] font-bold text-background">Demo profile</span>;

export function DentistShort({ d, n, demo }: { d: Dentist; n: number; demo: boolean }) {
  return (
    <article className="flex items-stretch overflow-hidden rounded-2xl bg-surface">
      <Portrait d={d} n={n} className="w-32 shrink-0 md:w-48" />
      <div className="flex flex-col items-start gap-1.5 p-4 md:p-6">
        {demo && <DemoTag />}
        <h3 className="text-xl leading-tight font-bold">{d.name}</h3><p className="leading-snug">{d.work}</p>
        <Link href={bookPath({ dentist: d.id })} className={buttonVariants({ variant: "link", className: "mt-auto text-left" })}>Book with {d.name}</Link>
      </div>
    </article>
  );
}

export function DentistFull({ d, n, demo }: { d: Dentist; n: number; demo: boolean }) {
  const row = "grid grid-cols-[8.5rem_1fr] gap-3 border-b py-2.5";
  return (
    <article className="grid overflow-hidden rounded-2xl border bg-surface md:grid-cols-[18rem_1fr]">
      <Portrait d={d} n={n} whole className="h-60 w-full md:h-full" />
      <div className="p-4 md:p-8">
        {demo && <DemoTag />}
        <h2 className="mt-2 text-2xl font-bold">{d.name}</h2><p className="mt-1">{d.work}</p>
        <dl className="mt-4 border-t">
          <div className={row}><dt className="text-muted-foreground">Qualification</dt><dd>{d.qualification ?? "Supplied by the clinic"}</dd></div>
          <div className={row}><dt className="text-muted-foreground">Registration number</dt><dd className="num">{d.registration ?? "Supplied by the clinic"}</dd></div>
          <div className={row}><dt className="text-muted-foreground">Speaks</dt><dd>{d.languages.join(", ")}</dd></div>
          <div className={row}><dt className="text-muted-foreground">Clinic days</dt><dd><ul>{groupHours(d.week.map((w) => w && { open: w.start, close: w.end }) as WeekHours).filter((g) => g.time !== "Closed").map((g) => <li key={g.days} className="mb-1 flex flex-wrap justify-between gap-x-4 last:mb-0"><span>{g.days}</span><span className="num">{g.time}</span></li>)}</ul></dd></div>
        </dl>
        <Link href={bookPath({ dentist: d.id })} className={buttonVariants({ className: "mt-5 max-md:w-full" })}>Book with {d.name}</Link>
      </div>
    </article>
  );
}
