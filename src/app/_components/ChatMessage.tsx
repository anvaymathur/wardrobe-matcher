import Link from "@/app/_components/ui/Link";
import type { ShopSearch } from "@/lib/ai/shopping";
import type { StylistUIMessage } from "@/lib/ai/stylistChat";
import type { ItemSummary } from "@/lib/types";
import { ChatText } from "./ChatText";
import { ItemPhoto, ItemThumb } from "./ItemPhoto";
import { LinkIcon, StylistIcon } from "./ui/icons";
import { button } from "./ui/styles";

export function Working({ label }: { label: string }) {
  return (
    <p className="flex animate-pulse items-center gap-2 text-muted">
      <StylistIcon /> {label}…
    </p>
  );
}

export function UserMessage({ message, byId }: { message: StylistUIMessage; byId: Map<string, ItemSummary> }) {
  const tagged = (message.metadata?.taggedItemIds ?? []).flatMap((id) => byId.get(id) ?? []);
  return (
    <div className="ml-auto flex max-w-[85%] flex-col items-end gap-1.5">
      {tagged.length > 0 && (
        <div className="flex gap-1.5">
          {tagged.map((item) => (
            <ItemThumb key={item.id} item={item}  />
          ))}
        </div>
      )}
      <p className="whitespace-pre-wrap rounded-2xl rounded-br-sm bg-raised px-4 py-2.5 [overflow-wrap:anywhere]">
        {message.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
      </p>
    </div>
  );
}

/** The reply, part by part. Web addresses in its text are never made clickable:
 * the only links are ones the app built itself. */
export function AssistantMessage({ message }: { message: StylistUIMessage }) {
  return (
    <div className="flex flex-col gap-3">
      {message.parts.map((part, i) => {
        switch (part.type) {
          case "text":
            return part.text ? <ChatText key={i} text={part.text} /> : null;
          case "tool-showItems":
            if (part.state === "output-error") return null;
            return part.state === "output-available" ? <Items key={i} {...part.output} /> : <Working key={i} label="Getting those out" />;
          case "tool-getItemDetails":
            return part.state === "output-available" || part.state === "output-error" ? null : <Working key={i} label="Looking through your closet" />;
          case "tool-findInShops":
            if (part.state === "output-error") return null;
            return part.state === "output-available" ? <Shopping key={i} searches={part.output.searches} /> : <Working key={i} label="Working out what to look for" />;
          default:
            return null;
        }
      })}
    </div>
  );
}

function Items({ items, caption }: { items: ItemSummary[]; caption: string | null }) {
  if (items.length === 0) return null;
  return (
    <div>
      {caption && <p className="mb-2 font-medium">{caption}</p>}
      <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        {items.map((item) => (
          <li key={item.id} className="w-28 shrink-0">
            <Link href={`/items/${item.id}`} className="block">
              <ItemPhoto item={item} sizes="112px" className="aspect-[4/5] rounded-md" />
              <span className="mt-1.5 line-clamp-2 text-[0.9375rem] font-medium leading-tight">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Shopping({ searches }: { searches: ShopSearch[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {searches.map((s) => (
        <li key={s.title} className="rounded-lg bg-raised p-4">
          <p className="text-lg font-semibold leading-tight">{s.title}</p>
          {s.reason && <p className="mt-1 leading-snug text-muted">{s.reason}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {s.links.map((link, i) => (
              <a key={link.shop} href={link.url} target="_blank" rel="noopener noreferrer" className={button(i === 0 ? "primary" : "line", "sm")}>
                {link.shop}
                {i === 0 && <LinkIcon className="size-4" />}
              </a>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
