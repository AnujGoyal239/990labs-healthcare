"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { bookPath } from "@/lib/site-view";

/** The Book buttons that are always on screen. On a treatment page they start with that treatment chosen. */
export function BookLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const { slug } = useParams<{ slug?: string }>();
  return <Link href={slug ? bookPath({ treatment: slug }) : "/book"} className={className}>{children}</Link>;
}
