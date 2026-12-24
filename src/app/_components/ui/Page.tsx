import Link from "@/app/_components/ui/Link";
import type { ReactNode } from "react";
import { ChevronLeftIcon } from "./icons";
import { button } from "./styles";

const WIDTH = { narrow: "max-w-xl", medium: "max-w-3xl", wide: "max-w-6xl" } as const;

/** Page frame: optional back link, title, one main action, then the content. */
export function Page({
  title,
  intro,
  back,
  action,
  width = "medium",
  children,
}: {
  title?: ReactNode;
  intro?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
  width?: keyof typeof WIDTH;
  children: ReactNode;
}) {
  return (
    <div className={`mx-auto w-full px-4 pb-10 pt-4 sm:px-6 sm:pt-8 ${WIDTH[width]}`}>
      {back && (
        <Link href={back.href} className="-ml-1.5 mb-1 inline-flex min-h-11 items-center gap-0.5 pr-3 font-medium text-muted hover:text-ink">
          <ChevronLeftIcon />
          <span className="max-w-60 truncate">{back.label}</span>
        </Link>
      )}
      {(title || action) && (
        <header className="mb-6 flex min-h-12 items-center justify-between gap-4">
          <div className="min-w-0">
            {typeof title === "string" ? <PageTitle>{title}</PageTitle> : title}
            {intro && <p className="mt-1.5 max-w-prose text-muted">{intro}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </div>
  );
}

export const pageTitle = "text-[2rem] font-bold leading-[1.05] tracking-[-0.02em]";

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className={`text-balance [overflow-wrap:anywhere] ${pageTitle}`}>{children}</h1>;
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xl font-bold tracking-[-0.01em]">{children}</h2>
      {aside && <span className="text-[0.9375rem] text-muted">{aside}</span>}
    </div>
  );
}

export function SettingsSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-bold tracking-[-0.01em]">{title}</h2>
      <div className="mt-1">{children}</div>
      {note && <p className="mt-1 max-w-prose text-[0.9375rem] leading-snug text-muted">{note}</p>}
    </section>
  );
}

/** Nothing here yet: what this is for, and the way to start. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg bg-raised px-5 py-8 sm:px-8 sm:py-10">
      <p className="text-xl font-bold tracking-[-0.01em]">{title}</p>
      {children && <p className="mt-1.5 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** What a page shows when what it's about is gone. */
export function NothingHere() {
  return (
    <Page>
      <Empty title="Nothing here" action={<Link href="/" className={button()}>Go to your closet</Link>}>
        It may have been deleted, or the link is wrong.
      </Empty>
    </Page>
  );
}

/** For the moment before a page has anything to show. */
export function Skeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto w-full max-w-6xl animate-pulse px-4 pt-4 sm:px-6 sm:pt-8">
      <div className="mb-6 h-10 w-40 rounded-lg bg-raised" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="aspect-[4/5] rounded-md bg-raised" />
        ))}
      </div>
    </div>
  );
}
