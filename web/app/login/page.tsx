import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/site-chrome";
import { safeNext } from "@/lib/safe-next";
import { brand } from "@/lib/brand";
import { listTemplates } from "@/lib/templates/list";
import { currentClaims } from "@/lib/supabase/server";

import { DraftSummary } from "./draft-summary";
import { GoogleButton } from "./google-button";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Sign in") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** A visitor who tried a design is sent here with `next=/create`; everyone else is a returning host. */
const savingDraft = (next: string) => next === "/create" || next.startsWith("/create?");

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 sm:py-12">
      <Logo />
      <Suspense fallback={<div className="mt-10 min-h-64" aria-busy="true" />}>
        <SignInBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignInBody({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNext(first(params.next));

  // Already signed in: nothing to do here, carry on.
  if (await currentClaims().catch(() => null)) redirect(next);

  const saving = savingDraft(next);
  const templates = saving ? await listTemplates() : [];

  return (
    <div className="mt-10 flex flex-1 flex-col gap-7">
      <div className="flex flex-col gap-2.5">
        <h1 className="font-display text-4xl leading-[1.1] tracking-tight">{saving ? "Sign in to save your invitation" : `Sign in to ${brand.name}`}</h1>
        <p className="text-lg leading-relaxed text-muted">{saving ? "Your design and details are kept on this device and will be here when you come back." : "Welcome back. Pick up your invitations where you left them."}</p>
      </div>
      {saving ? <DraftSummary names={Object.fromEntries(templates.map((t) => [t.id, t.name]))} /> : null}
      <div className="flex flex-col gap-3">
        {first(params.error) ? (
          <p role="alert" className="rounded-xl border border-danger px-4 py-3 text-sm font-semibold text-danger">
            Google sign-in did not finish. Please try again.
          </p>
        ) : null}
        <GoogleButton next={next} />
        <p className="text-center text-sm text-muted">Use your Google account. There is no password to remember. Only the family signs in; your guests open the link with nothing to sign in to.</p>
      </div>
      <Link href={saving ? "/templates" : "/"} className="mt-auto inline-flex min-h-11 items-center justify-center text-[15px] font-medium underline underline-offset-4">
        {saving ? "Back to the designs" : "Back to the home page"}
      </Link>
    </div>
  );
}
