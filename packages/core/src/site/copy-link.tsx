"use client";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";

/** Copies this page's private link, so the patient can check the status later. */
export function CopyLink({ noun }: { noun: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      toast(`Link copied. Use it to check your ${noun} later.`);
    } catch {
      toast("Copying is blocked here. Save this page as a bookmark instead.");
    }
  };
  return <Button onClick={copy}><Copy aria-hidden />Copy the link to this page</Button>;
}
