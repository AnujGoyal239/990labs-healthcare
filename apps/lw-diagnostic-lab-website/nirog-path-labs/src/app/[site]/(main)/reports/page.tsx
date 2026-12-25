import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { ContactLink } from "@/components/site/contact";
import { PageIntro } from "@990labs/core/site/page-intro";
import { ReportForm } from "@/components/site/report-form";
import { buttonVariants } from "@990labs/core/ui/button";
import { DEMO_REPORT_CODE, demoReportId } from "@/lib/demo-report";

export const metadata: Metadata = { title: "Reports", description: "Open your report with your booking ID and access code." };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap max-w-4xl pt-7 pb-14 md:pt-12">
      <PageIntro title="Open your report">{site.demo ? "Use the booking ID and access code from the lab." : `Contact ${site.name} to get your report.`}</PageIntro>
      {site.demo ? (
        <div className="grid gap-x-16 gap-y-8 md:grid-cols-[1.3fr_1fr]">
          <ReportForm />
          <aside className="h-fit rounded-lg bg-tint p-5">
            <h2 className="text-xl font-bold">Try the sample</h2>
            <p className="mt-1">This demo has one made-up report. Type these details:</p>
            <dl className="mt-3">
              <dt className="text-base text-muted-foreground">Booking ID</dt><dd className="num text-xl font-bold select-all">{demoReportId(site.bookingPrefix)}</dd>
              <dt className="mt-2 text-base text-muted-foreground">Access code</dt><dd className="num text-xl font-bold select-all">{DEMO_REPORT_CODE}</dd>
            </dl>
          </aside>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3"><ContactLink kind="call" className={buttonVariants()} /><ContactLink kind="whatsapp" className={buttonVariants({ variant: "outline" })} /></div>
      )}
    </div>
  );
}
