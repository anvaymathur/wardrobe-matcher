import type { Metadata } from "next";
import { signIn } from "@/auth";
import { HangerIcon } from "../_components/ui/icons";
import { button } from "../_components/ui/styles";

export const metadata: Metadata = { title: "Sign in" };

/** Only ever return to a page of this app ("//evil.com" is another site). */
const safePath = (next: string | undefined) => (next && /^\/(?![/\\])/.test(next) ? next : "/");

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto flex min-h-[85dvh] w-full max-w-sm flex-col justify-center px-6">
      <HangerIcon className="size-12 text-accent" strokeWidth={1.25} />
      <h1 className="mt-5 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight">
        Know what goes with what.
      </h1>
      <p className="mt-3 text-muted">Keep your clothes in one place, match them up, and plan the week ahead.</p>
      <form
        className="mt-8"
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: safePath(next) });
        }}
      >
        <button type="submit" className={`${button()} w-full`}>
          Continue with Google
        </button>
      </form>
    </div>
  );
}
