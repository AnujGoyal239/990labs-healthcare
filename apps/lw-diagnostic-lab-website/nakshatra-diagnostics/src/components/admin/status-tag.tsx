import type { Status } from "@/db/schema";
import { statusLabel } from "@/lib/status";
import { cn } from "@/lib/utils";

const look: Record<Status, string> = {
  new: "border-primary bg-primary text-primary-foreground",
  confirmed: "border-primary bg-tint-strong text-foreground",
  collected: "border-input bg-tint text-foreground",
  ready: "border-foreground bg-foreground text-background",
  cancelled: "border-dashed border-input bg-surface text-muted-foreground line-through",
};
export const StatusTag = ({ status }: { status: Status }) => <span className={cn("inline-block shrink-0 rounded-md border-2 px-2 py-0.5 text-[0.9375rem] leading-snug font-bold", look[status])}>{statusLabel[status]}</span>;
