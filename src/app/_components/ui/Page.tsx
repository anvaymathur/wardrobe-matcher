import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeftIcon } from "./icons";
import { button, panel } from "./styles";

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
    <div className={`mx-auto w-full px-4 pb-10 pt-5 sm:px-6 sm:pt-8 ${WIDTH[width]}`}>
      {back && (
        <Link href={back.href} className="-ml-1.5 mb-2 inline-flex min-h-9 items-center gap-0.5 pr-2 text-sm font-medium text-muted hover:text-ink">
          <ChevronLeftIcon className="size-4.5" />
          {back.label}
        </Link>
      )}
      {(title || action) && (
        <header className="mb-5 flex min-h-11 items-center justify-between gap-4">
          <div className="min-w-0">
            {typeof title === "string" ? <PageTitle>{title}</PageTitle> : title}
            {intro && <p className="mt-1 max-w-prose text-[0.9375rem] text-muted">{intro}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-balance font-display text-[1.75rem] font-semibold leading-tight tracking-tight">{children}</h1>;
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{children}</h2>
      {aside && <span className="text-sm text-muted">{aside}</span>}
    </div>
  );
}

export function SettingsSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className={`${panel} px-4 py-2`}>{children}</div>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
    </section>
  );
}

/** Nothing here yet: what this is for, and the way to start. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-balance text-[0.9375rem] text-muted">{children}</p>}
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
