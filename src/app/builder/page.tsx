import Link from "@/app/_components/ui/Link";
import { redirect } from "next/navigation";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { OutfitPicker } from "@/app/_components/OutfitPicker";
import { Empty, Page, SectionTitle } from "@/app/_components/ui/Page";
import { FEATURES } from "@/lib/features";
import { getItem, getItems } from "@/lib/items";
import { getPairingsForItem } from "@/lib/pairings";
import { tierLabel } from "@/lib/types";

export default async function BuilderPage({ searchParams }: { searchParams: Promise<{ itemId?: string }> }) {
  if (!FEATURES.shuffle) redirect("/");
  const { itemId } = await searchParams;
  const [items, selected] = await Promise.all([getItems(), itemId ? getItem(itemId) : null]);
  const matches = selected ? await getPairingsForItem(selected.id) : [];

  return (
    <Page title="Outfit builder" intro="Pick an item to see everything it goes with, best first.">
      <OutfitPicker items={items} selectedId={selected?.id} />
      {selected && (
        <section className="mt-8">
          <SectionTitle>Goes with {selected.name}</SectionTitle>
          {matches.length === 0 ? (
            <Empty title="No matches yet" action={<Link href={`/items/${selected.id}`} className="font-medium text-ink">Add some on its page</Link>} />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {matches.map(({ pairingId, tier, item }) => (
                <li key={pairingId} className="min-w-0">
                  <Link href={`/items/${item.id}`} className="block">
                    <ItemPhoto item={item} sizes="(min-width: 640px) 230px, 50vw" className="aspect-[4/5] rounded-md" />
                    <span className="mt-2 block truncate font-medium">{item.name}</span>
                    <span className="block text-sm text-muted">{tierLabel(tier)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Page>
  );
}
