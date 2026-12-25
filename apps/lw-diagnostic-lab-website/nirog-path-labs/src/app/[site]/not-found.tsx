import Link from "next/link";
import { buttonVariants } from "@990labs/core/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="wrap flex min-h-[70dvh] flex-col items-start justify-center gap-4">
      <h1 className="heading">We could not find this page</h1>
      <p>The link may be old or typed wrong.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className={buttonVariants()}>Go to the home page</Link>
        <Link href="/book" className={buttonVariants({ variant: "outline" })}>Book a test</Link>
      </div>
    </main>
  );
}
