"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="wrap flex min-h-[70dvh] flex-col items-start justify-center gap-4">
      <h1 className="heading">This page did not load</h1>
      <p>Check your internet connection, then try again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
