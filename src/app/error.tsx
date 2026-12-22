"use client";

import { useEffect } from "react";
import { Empty, Page } from "./_components/ui/Page";
import { button } from "./_components/ui/styles";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Page>
      <Empty
        title="This page didn't load"
        action={
          <div className="flex gap-2">
            <button type="button" onClick={reset} className={button()}>
              Try again
            </button>
            {/* A full page load, in case the session is what broke. */}
            <a href="/signin" className={button("soft")}>
              Sign in again
            </a>
          </div>
        }
      >
        Your clothes are safe. It&apos;s usually a dropped connection.
      </Empty>
    </Page>
  );
}
