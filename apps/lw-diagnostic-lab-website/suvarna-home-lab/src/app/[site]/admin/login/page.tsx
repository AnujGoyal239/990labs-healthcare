import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../sites";
import { LoginForm } from "@/components/admin/login-form";
import { DemoLabel, Logo } from "@/components/site/chrome";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  if (await currentAdmin(site.id)) redirect("/admin");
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
