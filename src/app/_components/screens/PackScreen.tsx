import Link from "@/app/_components/ui/Link";
import { PackingList } from "@/app/_components/PackingList";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import type { ItemSummary } from "@/lib/types";

export function PackScreen({ id, name, items }: { id: string; name: string; items: ItemSummary[] }) {
  return (
    <Page title={name} intro="Tick things off as you pack." back={{ href: "/", label: "Closet" }} width="narrow">
      {items.length === 0 ? (
        <Empty title="Nothing to pack yet" action={<Link href={`/collections/${id}/edit`} className={button()}>Add items</Link>} />
      ) : (
        <PackingList id={id} items={items} />
      )}
    </Page>
  );
}
