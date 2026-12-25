import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { catalogue } from "../../../../../sites/catalogue";
import type { TestId } from "../../../../../sites/catalogue";
import { getDb } from "@/db/client";
import type { Status } from "@/db/schema";
import { ClearCart, CopyLink, DoneRack } from "@/components/book/done";
import { ContactLink } from "@/components/site/contact";
import { DemoLabel, Footer, Header } from "@/components/site/chrome";
import { buttonVariants } from "@/components/ui/button";
import { rupees } from "@/lib/money";
import { formatDay, formatLongDay, formatRange, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { getBookingByToken } from "@/server/bookings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false } };

const flow: Status[] = ["new", "confirmed", "collected", "ready"];

export default async function Page({ params, searchParams }: { params: Promise<{ site: string; token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { site: siteId, token } = await params;
  const site = siteById(siteId);
  if (!site || token.length > 100) notFound();
  const b = await getBookingByToken(await getDb(), site.id, token);
  if (!b) notFound();
  const isNew = (await searchParams).new === "1" && b.status === "new";
  const cancelled = b.status === "cancelled";
  const at = flow.indexOf(b.status);

  const labels: Record<Status, [string, string]> = {
    new: ["Booking saved", `${site.shortName} will check it and confirm.`],
    confirmed: ["Confirmed by the lab", b.mode === "home" ? "Your home visit is confirmed." : "Your lab visit is confirmed."],
    collected: ["Sample collected", "Your sample is being tested."],
    ready: ["Report ready", "The lab will tell you how to get your report."],
    cancelled: ["Cancelled", "This booking was cancelled."],
  };
  const heading = cancelled ? "This booking was cancelled" : isNew ? "Your booking is saved" : labels[b.status][0];
  const ids = b.items.flatMap((i) => (i.itemType === "test" ? [i.itemId] : (site.packages.find((p) => p.id === i.itemId)?.tests ?? []))) as TestId[];
  const special = ids.map((id) => catalogue[id]).filter((t) => t && !t.preparation.startsWith("No special"));
  const prep = [...new Set(special.map((t) => t.preparation))].map((text) => ({ text, tests: special.filter((t) => t.preparation === text).map((t) => t.short) }));

  return (
    <>
      <DemoLabel site={site} />
      <Header site={site} booking />
      <main id="main" tabIndex={-1} className="wrap grid gap-x-16 gap-y-8 pt-7 pb-12 outline-none md:grid-cols-[1.3fr_1fr] md:pt-12">
        {isNew && <ClearCart />}
        <div>
          <h1 className="heading">{heading}</h1>
          <p className="mt-2 text-lg leading-snug">
            {cancelled ? <>Contact {site.name} if you did not expect this.</> : <>{site.name} {b.mode === "home" ? "comes to you" : "expects you at the lab"} on <strong>{formatLongDay(b.start)}, {formatRange(b.start, b.end)}</strong>.</>}
          </p>
          {isNew && <div className="mt-6 max-w-md"><DoneRack ids={ids} /></div>}

          {!cancelled && (
            <section className="mt-8" aria-labelledby="progress">
              <h2 id="progress" className="text-xl font-bold">Progress</h2>
              <ol className="mt-4">
                {flow.map((s, i) => {
                  const done = i <= at;
                  const event = b.events.find((e) => e.status === s);
                  return (
                    <li key={s} aria-current={i === at ? "step" : undefined} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < flow.length - 1 && <span aria-hidden className={cn("absolute top-6 bottom-0 left-[0.6875rem] w-0.5", i < at ? "bg-primary" : "bg-border")} />}
                      <span aria-hidden className={cn("mt-0.5 size-6 shrink-0 rounded-full border-2", done ? "border-primary bg-primary" : "border-input bg-surface")} />
                      <div className={done ? "" : "text-muted-foreground"}>
                        <p className={cn("leading-snug", i === at && "font-bold")}>{labels[s][0]}<span className="sr-only">{done ? ", done" : ", not yet"}</span></p>
                        {i === at && <p className="text-base">{labels[s][1]}</p>}
                        {event && <p className="num text-base text-muted-foreground">{formatDay(event.at)}, {formatTime(event.at)}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {!cancelled && at < 2 && prep.length > 0 && (
            <section className="mt-8 rounded-lg bg-tint p-4 md:p-5">
              <h2 className="text-xl font-bold">Before your test</h2>
              <ul className="mt-2 flex flex-col gap-2">{prep.map((p) => <li key={p.text}><strong>{p.tests.join(", ")}:</strong> {p.text}</li>)}</ul>
            </section>
          )}
        </div>

        <aside aria-label="Booking details" className="h-fit rounded-lg border bg-surface p-4 md:p-6">
          <p className="text-muted-foreground">Booking ID</p>
          <p className="num text-2xl font-bold">{b.publicId}</p>
          <ul className="mt-4 border-t">
            {b.items.map((i) => <li key={i.itemType + i.itemId} className="flex justify-between gap-3 border-b py-2.5 leading-snug"><span>{i.name}</span><span className="num font-bold">{rupees(i.price)}</span></li>)}
            {b.fee > 0 && <li className="flex justify-between gap-3 border-b py-2.5"><span>Home collection</span><span className="num font-bold">{rupees(b.fee)}</span></li>}
          </ul>
          <p className="flex items-baseline justify-between pt-3 text-xl font-bold"><span>Total</span><span className="num">{rupees(b.total)}</span></p>
          <p className="mt-1 text-base text-muted-foreground">Pay at collection or at the lab.</p>
          <div className="mt-5 flex flex-col gap-2">
            <CopyLink />
            <div className="grid grid-cols-2 gap-2">
              <ContactLink kind="call" className={buttonVariants({ variant: "outline", className: "px-2" })} />
              <ContactLink kind="whatsapp" text={`Hello ${site.name}, my booking ID is ${b.publicId}.`} className={buttonVariants({ variant: "outline", className: "px-2" })} />
            </div>
          </div>
          <p className="mt-3 text-base text-muted-foreground">Keep the link private. Anyone who has it can see this page.</p>
        </aside>
      </main>
      <Footer site={site} />
    </>
  );
}
