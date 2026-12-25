"use client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { send } from "./api";

export function LogoutButton() {
  return <Button variant="ghost" size="sm" onClick={async () => { const r = await send("/api/admin/logout"); if (r.ok) window.location.assign("/admin/login"); else toast(r.message); }}>Log out</Button>;
}
