import type { BaseSite } from "../lib/site";
import { PageIntro } from "./page-intro";

export function Policy({ site, owner, title, parts }: { site: BaseSite; owner: string; title: string; parts: [string, string[]][] }) {
  return (
    <div className="wrap max-w-3xl pt-7 pb-14 md:pt-12">
      <PageIntro title={title} />
      {site.demo && <p className="mb-8 rounded-lg border-2 border-foreground bg-surface p-4"><strong>Draft.</strong> A qualified lawyer must review this page before a real {owner} uses it.</p>}
      {parts.map(([h, ps]) => <section key={h} className="mb-7"><h2 className="text-xl font-bold">{h}</h2>{ps.map((p) => <p key={p} className="mt-2">{p}</p>)}</section>)}
    </div>
  );
}
