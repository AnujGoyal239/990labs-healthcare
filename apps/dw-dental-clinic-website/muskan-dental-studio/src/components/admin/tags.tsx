import { cn } from "cn";
import type { Status } from "@/db/schema";
import { statusLabel } from "@/lib/status";

const look: Record<Status, string> = {
  requested: "border-primary bg-primary text-primary-foreground", confirmed: "border-primary bg-tint-strong text-foreground", completed: "border-foreground bg-foreground text-background",
  cancelled: "border-dashed border-input bg-surface text-muted-foreground line-through", no_show: "border-destructive bg-destructive-tint text-destructive",
};
const base = "inline-block shrink-0 rounded-md border-2 px-2 py-0.5 text-[0.9375rem] leading-snug font-bold";
export const StatusTag = ({ status }: { status: Status }) => <span className={cn(base, look[status])}>{statusLabel[status]}</span>;
export const UrgentTag = () => <span className={cn(base, "border-destructive bg-destructive text-white")}>Urgent</span>;
