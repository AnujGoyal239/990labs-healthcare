"use client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { send } from "./api";

export function LogoutButton({ side = false }: { side?: boolean }) {
  return <Button variant="ghost" size="sm" className={side ? "justify-start border-0 px-3 font-medium text-primary-foreground hover:bg-primary-hover" : "px-2"} onClick={async () => { const r = await send("/api/admin/logout"); if (r.ok) window.location.assign("/admin/login"); else toast(r.message); }}>Log out</Button>;
}
