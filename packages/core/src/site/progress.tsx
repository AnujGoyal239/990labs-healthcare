import { cn } from "cn";
import { formatDay, formatTime } from "../lib/time";

export interface Stage { key: string; label: string; text: string; at?: Date }

/** What has happened and what comes next, for a patient's status page. */
export function Progress({ stages, current }: { stages: Stage[]; current: number }) {
  return (
    <ol className="mt-4">
      {stages.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s.key} aria-current={i === current ? "step" : undefined} className="relative flex gap-4 pb-5 last:pb-0">
            {i < stages.length - 1 && <span aria-hidden className={cn("absolute top-6 bottom-0 left-[0.6875rem] w-0.5", i < current ? "bg-primary" : "bg-border")} />}
            <span aria-hidden className={cn("mt-0.5 size-6 shrink-0 rounded-full border-2", done ? "border-primary bg-primary" : "border-input bg-surface")} />
            <div className={done ? "" : "text-muted-foreground"}>
              <p className={cn("leading-snug", i === current && "font-bold")}>{s.label}<span className="sr-only">{done ? ", done" : ", not yet"}</span></p>
              {i === current && <p className="text-base">{s.text}</p>}
              {s.at && <p className="num text-base text-muted-foreground">{formatDay(s.at)}, {formatTime(s.at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
