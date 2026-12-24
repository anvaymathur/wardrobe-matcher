import type { Metadata } from "next";
import { signIn } from "@/auth";
import { dayNumber, dayName, weekDays } from "@/lib/weekDates";
import { Garment } from "../_components/ui/Garment";
import { button } from "../_components/ui/styles";
import { pageTitle } from "../_components/ui/Page";

export const metadata: Metadata = { title: "Sign in" };

/** Only ever return to a page of this app ("//evil.com" is another site). */
const safePath = (next: string | undefined) => (next && /^\/(?![/\\])/.test(next) ? next : "/");

const RAIL = [
  ["TOP", "light blue"],
  ["BOTTOM", "denim"],
  ["OUTERWEAR", "olive"],
  ["SHOES", "brown"],
  ["TOP", "burgundy"],
  ["BOTTOM", "stone"],
  ["OUTERWEAR", "navy"],
] as const;
const TILT = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2", "rotate-1", "-rotate-3"];

/** A week of clothes hanging on a rail, each with its day's ticket. */
const Rail = () => (
  <div aria-hidden className="relative flex justify-center overflow-hidden pb-6">
    <span className="absolute inset-x-0 top-0 h-1.5 bg-ink" />
    {weekDays("2026-01-05").map((date, i) => (
      <span key={date} data-day={dayNumber(date)} className={`relative mt-7 -mx-1 flex w-28 shrink-0 origin-top flex-col items-center rounded-lg bg-day px-2 pb-3 pt-9 text-ticket-ink sm:w-32 ${TILT[i]}`}>
        <span className="absolute top-2 size-4 rounded-full bg-bg" />
        <span className="absolute -top-7 h-11 w-0.5 bg-ink" />
        <Garment category={RAIL[i][0]} color={RAIL[i][1]} className="w-full" />
        <span className="mt-1 text-xl font-bold leading-none">{dayName(date)}</span>
      </span>
    ))}
  </div>
);

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-col justify-center pb-10">
      <Rail />
      <div className="mx-auto w-full max-w-sm px-6">
        <h1 className={`text-balance ${pageTitle} !text-[2.75rem]`}>Know what goes with what.</h1>
        <p className="mt-4 text-lg leading-snug text-muted">Keep your clothes in one place, match them up, and plan the week ahead.</p>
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
    </div>
  );
}
