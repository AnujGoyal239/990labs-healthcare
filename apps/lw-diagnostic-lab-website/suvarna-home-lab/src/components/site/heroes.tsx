"use client";
import Image from "next/image";
import Link from "next/link";
import type { Photo } from "../../../sites/types";
import { useRouter } from "next/navigation";
import { countContainers, countTests } from "@/lib/cart";
import { formatRange, formatTime, indiaDay, addDays, formatDay } from "@990labs/core/lib/time";
import { useSlots } from "@/lib/use-slots";
import { Button, buttonVariants } from "@990labs/core/ui/button";
import { useCart, useSite } from "./provider";
import { Rack } from "./rack";
import { TestFinder } from "./test-list";
import { Total } from "./total";

function Tally({ empty }: { empty: string }) {
  const { tests, perTube, total } = useCart();
  return (
    <div className="flex min-h-14 items-center justify-between gap-3">
      <p role="status" className="leading-snug">
        {tests.length ? <><strong>{countTests(tests.length)}</strong>, {countContainers(perTube)}</> : empty}
      </p>
      {tests.length > 0 && (
        <div className="flex items-center gap-4">
          <Total paise={total} className="text-2xl font-bold" />
          <Link href="/book" className={buttonVariants({ className: "max-md:hidden" })}>Book {countTests(tests.length)}</Link>
        </div>
      )}
    </div>
  );
}

/** The next free home visit, read live from the booking system. */
function NextVisit() {
  const { status, days } = useSlots("home");
  const router = useRouter();
  const { patch } = useCart();
  const s = days?.flatMap((d) => d.slots).find((x) => x.state === "open");
  if (status === "error" || (days && !s)) return null;
  return (
    <button
      type="button" disabled={!s} onClick={() => { if (s) { patch({ mode: "home", slotId: s.id }); router.push("/book"); } }}
      className="absolute bottom-4 left-4 flex min-h-16 min-w-60 items-center gap-3 rounded-xl bg-surface px-4 py-2.5 text-left text-foreground shadow-[0_6px_24px_rgb(0_0_0/0.22)] transition-transform duration-150 active:scale-[0.98]"
    >
      <span aria-hidden className="size-3 shrink-0 rounded-full bg-[#2f9e5b]" />
      <span className="leading-tight"><span className="block text-base">Next free home visit</span>
        {s ? <strong className="block">{dayName(s.start)}, {formatRange(s.start, s.end)}</strong> : <span className="skeleton mt-1 block h-5 w-44" />}</span>
    </button>
  );
}

function dayName(start: string) {
  const [today, day] = [indiaDay(new Date()), indiaDay(new Date(start))];
  return day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : formatDay(start);
}

interface HeroProps { tagline: string; photo: Photo | null }

/** Nirog: a real rack of samples, then the patient's own rack to fill. */
export function RackHero({ tagline, photo }: HeroProps) {
  const site = useSite();
  return (
    <>
      <section className="md:wrap grid md:grid-cols-[1fr_1.15fr] md:items-center md:gap-12 md:py-12">
        <div className="px-4 pt-7 pb-6 md:p-0">
          <h1 className="title">Blood tests at home in {site.city}</h1>
          <p className="mt-3 text-lg leading-snug md:mt-5 md:text-xl">{tagline}</p>
          <div className="mt-5 flex flex-wrap gap-3 md:mt-8">
            <Link href="/book" className={buttonVariants()}>Book a test</Link>
            <Link href="/tests" className={buttonVariants({ variant: "outline" })}>See all prices</Link>
          </div>
        </div>
        <div className="relative aspect-[5/4] overflow-hidden bg-tint md:aspect-[6/5] md:rounded-[2rem]">
          {photo ? <Image src={photo.src} alt={photo.alt} fill preload sizes="(min-width: 768px) 600px, 100vw" className="object-cover object-[30%_50%]" /> : <div className="flex h-full items-center p-6"><Rack compact /></div>}
          <NextVisit />
        </div>
      </section>
      <section className="mt-0 bg-tint py-10 md:mt-8 md:py-16">
        <div className="wrap grid gap-x-16 gap-y-7 md:grid-cols-2">
          <div>
            <h2 className="heading">Fill your rack</h2>
            <p className="mt-2 text-lg leading-snug">Add a test and watch it go into the tube it needs.</p>
            <div className="mt-7 md:mt-12"><Rack open /></div>
            <div className="mt-2 md:mt-4"><Tally empty="Your rack is empty." /></div>
          </div>
          <div className="rounded-xl bg-surface p-4 md:p-6"><TestFinder linked /></div>
        </div>
      </section>
    </>
  );
}

/** Sample 2: one bold band with the microscope, then every price straight away. */
export function PricesHero({ tagline, photo }: HeroProps) {
  const site = useSite();
  const { tests } = useCart();
  return (
    <section>
      <div className="relative overflow-hidden bg-primary text-primary-foreground">
        {photo && <div className="relative h-52 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[52%] md:[clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]"><Image src={photo.src} alt={photo.alt} fill preload sizes="(min-width: 768px) 52vw, 100vw" className="object-cover object-[20%_30%]" /></div>}
        <div className="wrap relative pt-7 pb-24 md:pt-24 md:pb-44">
          <div className="md:max-w-[29rem]">
            <h1 className="title md:text-6xl">What does a blood test cost in {site.city}?</h1>
            <p className="mt-3 text-lg leading-snug md:mt-5 md:text-xl">{site.name}: {site.tests.length} tests. {tagline}</p>
          </div>
        </div>
      </div>
      <div className="wrap relative -mt-16 pb-4 md:-mt-28">
        <div className="bg-surface p-4 shadow-[0_10px_40px_rgb(20_30_80/0.14)] md:p-8">
          <TestFinder all linked />
          {tests.length > 0 && <div className="sticky bottom-20 -mx-4 mt-2 bg-tint-strong px-4 md:bottom-0 md:-mx-8 md:px-8"><Tally empty="" /></div>}
        </div>
      </div>
    </section>
  );
}

/** Sample 3: the next free home visits come first. */
export function SlotsHero({ tagline, photo }: HeroProps) {
  const site = useSite();
  const router = useRouter();
  const { patch } = useCart();
  const { status, days, reload } = useSlots("home");
  const next = days?.flatMap((d) => d.slots.filter((s) => s.state === "open").map((s) => ({ ...s, day: d.day }))).slice(0, 4);

  return (
    <>
      <section className="bg-primary text-primary-foreground">
        <div className="wrap grid gap-7 py-8 md:grid-cols-2 md:items-center md:gap-14 md:py-14">
          <div>
            <h1 className="title">We collect your sample at home in {site.city}</h1>
            <p className="mt-3 text-xl leading-snug font-medium">{tagline}</p>
            {photo && <div className="relative mt-6 aspect-[16/10] overflow-hidden rounded-[2rem_2rem_2rem_6rem] md:aspect-[16/9]"><Image src={photo.src} alt={photo.alt} fill preload sizes="(min-width: 768px) 520px, 100vw" className="object-cover" /></div>}
          </div>
          <div className="rounded-xl bg-surface p-4 text-foreground md:p-6">
            <h2 className="font-display text-xl font-bold">Next free times</h2>
            <div className="mt-3 min-h-[17.5rem]" aria-busy={status === "loading"}>
              {status === "loading" && <div className="grid gap-2"><span className="sr-only">Loading times</span>{[0, 1, 2, 3].map((i) => <span key={i} className="skeleton h-16" />)}</div>}
              {status === "error" && <div className="flex flex-col items-start gap-3"><p>The times did not load. Check your internet connection.</p><Button variant="outline" onClick={reload}>Load times again</Button></div>}
              {next?.length === 0 && <p>No free home visits in the next 7 days. You can still visit the lab.</p>}
              {next && next.length > 0 && (
                <ul className="grid gap-2">
                  {next.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button" onClick={() => { patch({ mode: "home", slotId: s.id }); router.push("/book"); }}
                        className="flex min-h-16 w-full items-center justify-between gap-3 rounded-lg bg-tint px-4 text-left transition-colors duration-150 hover:bg-tint-strong"
                      >
                        <span className="leading-snug"><strong className="block">{dayName(s.start)}, {formatTime(s.start)}</strong><span className="text-base text-muted-foreground">We arrive {formatRange(s.start, s.end)}</span></span>
                        <span className="font-bold text-brand-text underline underline-offset-4">Choose</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="wrap grid gap-x-16 gap-y-8 py-10 md:grid-cols-[1.2fr_1fr] md:py-16">
        <TestFinder linked />
        <div className="order-first md:order-none"><h2 className="heading mb-5">Which tubes will you need?</h2><Rack /><Tally empty="Add a test to fill a tube." /></div>
      </section>
    </>
  );
}
