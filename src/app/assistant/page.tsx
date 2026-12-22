import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { PlusIcon } from "@/app/_components/ui/icons";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { listThreads } from "@/lib/chat";
import { requireUserId } from "@/lib/currentUser";

export const metadata: Metadata = { title: "Stylist" };

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export default async function StylistPage() {
  const threads = await listThreads(await requireUserId());
  const start = (
    <Link href="/assistant/new" className={button("stylist")}>
      <PlusIcon /> New chat
    </Link>
  );
  return (
    <Page title="Stylist" action={threads.length > 0 && start}>
      {threads.length === 0 ? (
        <Empty title="Ask about anything you wear" action={start}>
          The stylist knows your closet. Ask what to wear, what goes with an item, or what to buy next.
        </Empty>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {threads.map((t) => (
            <li key={t.id} className="flex items-center">
              <Link href={`/assistant/${t.id}`} className="min-w-0 flex-1 py-3">
                <span className="block truncate font-medium">{t.title}</span>
                <span className="block text-sm text-muted">{date.format(t.updatedAt)}</span>
              </Link>
              <DeleteButton kind="chat" id={t.id} name="this chat" iconOnly />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
