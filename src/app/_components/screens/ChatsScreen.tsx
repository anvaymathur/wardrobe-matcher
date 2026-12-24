import Link from "@/app/_components/ui/Link";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { PlusIcon } from "@/app/_components/ui/icons";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export function ChatsScreen({ threads }: { threads: { id: string; title: string; updatedAt: Date }[] }) {
  const start = (
    <Link href="/assistant/new" className={button()}>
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
              <Link href={`/assistant/${t.id}`} className="min-w-0 flex-1 py-3.5">
                <span className="block truncate text-lg font-semibold leading-tight">{t.title}</span>
                <span className="mt-0.5 block text-[0.9375rem] text-muted">{date.format(t.updatedAt)}</span>
              </Link>
              <DeleteButton kind="chat" id={t.id} name="this chat" iconOnly />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
