"use client";
import { ContactButton, type ContactProps } from "@990labs/core/site/contact-link";
import { useSite } from "./provider";

export function ContactLink({ text, ...props }: ContactProps & { text?: string }) {
  const site = useSite();
  return <ContactButton {...props} owner="the clinic" number={props.kind === "call" ? site.phone : site.whatsapp} text={text ?? `Hello ${site.name}, I would like to ask about an appointment.`} />;
}
