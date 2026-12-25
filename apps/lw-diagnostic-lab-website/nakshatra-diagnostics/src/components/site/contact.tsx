"use client";
import { MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { useSite } from "./provider";

/** Call or WhatsApp. Demo brands have no number, so nobody rings a stranger by mistake. */
export function ContactLink({ kind, className, children, text }: { kind: "call" | "whatsapp"; className?: string; children?: React.ReactNode; text?: string }) {
  const site = useSite();
  const number = kind === "call" ? site.phone : site.whatsapp;
  const inner = (
    <>
      {kind === "call" ? <Phone aria-hidden /> : <MessageCircle aria-hidden />}
      {children ?? (kind === "call" ? "Call" : "WhatsApp")}
    </>
  );
  if (!number)
    return (
      <button type="button" className={className} onClick={() => toast(kind === "call" ? "Demo only: this button will call the lab's own number." : "Demo only: this button will open WhatsApp with the lab's own number.")}>
        {inner}
      </button>
    );
  const href = kind === "call" ? `tel:+91${number}` : `https://wa.me/91${number}?text=${encodeURIComponent(text ?? `Hello ${site.name}, I have a question about a test.`)}`;
  return <a className={className} href={href} {...(kind === "whatsapp" && { target: "_blank", rel: "noreferrer" })}>{inner}</a>;
}
