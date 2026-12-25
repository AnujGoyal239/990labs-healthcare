"use client";
import { MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";

export interface ContactProps { kind: "call" | "whatsapp"; className?: string; children?: React.ReactNode }

/** Call or WhatsApp. Demos have no number, so nobody rings a stranger by mistake. */
export function ContactButton({ kind, className, children, number, text, owner }: ContactProps & { number: string | null; text: string; owner: string }) {
  const inner = <>{kind === "call" ? <Phone aria-hidden /> : <MessageCircle aria-hidden />}{children ?? (kind === "call" ? "Call" : "WhatsApp")}</>;
  if (!number)
    return <button type="button" className={className} onClick={() => toast(kind === "call" ? `Demo only: this button will call ${owner}'s own number.` : `Demo only: this button will open WhatsApp with ${owner}'s own number.`)}>{inner}</button>;
  const href = kind === "call" ? `tel:+91${number}` : `https://wa.me/91${number}?text=${encodeURIComponent(text)}`;
  return <a className={className} href={href} {...(kind === "whatsapp" && { target: "_blank", rel: "noreferrer" })}>{inner}</a>;
}
