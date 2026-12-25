import type { BaseSite } from "../lib/site";
import { DemoLabel, Logo } from "../site/brand";
import { LoginForm } from "./login-form";

export function LoginPage({ site }: { site: BaseSite }) {
  return (
    <>
      <DemoLabel site={site} />
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-12 outline-none md:py-24">
        <Logo site={site} />
        <h1 className="heading">Staff login</h1>
        <LoginForm />
      </main>
    </>
  );
}
