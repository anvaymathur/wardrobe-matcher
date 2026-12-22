import Link from "next/link";
import { SEARCH_TOOL, searchResultUrls, verifyProducts, type ProductCard } from "@/lib/ai/products";
import type { StylistUIMessage } from "@/lib/ai/stylistChat";
import type { ItemSummary } from "@/lib/types";
import { ChatText } from "./ChatText";
import { ItemPhoto, ItemThumb } from "./ItemPhoto";
import { LinkIcon, StylistIcon } from "./ui/icons";

export function Working({ label }: { label: string }) {
  return (
    <p className="flex animate-pulse items-center gap-2 text-muted">
      <StylistIcon className="size-4.5 text-stitch" /> {label}…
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
            <ItemThumb key={item.id} item={item} size="size-14" />
          ))}
        </div>
      )}
      <p className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-raised px-4 py-2.5 [overflow-wrap:anywhere]">
        {message.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
      </p>
    </div>
  );
}

/** The reply, part by part. Links and products only count if they came from a
 * web search in this same message. */
export function AssistantMessage({ message }: { message: StylistUIMessage }) {
  const found = searchResultUrls(message.parts);
  const allowedLinks = new Set(found.keys());
  return (
    <div className="flex flex-col gap-3">
      {message.parts.map((part, i) => {
        switch (part.type) {
          case "text":
            return part.text ? <ChatText key={i} text={part.text} allowedLinks={allowedLinks} /> : null;
          case "tool-showItems":
            if (part.state === "output-error") return null;
            return part.state === "output-available" ? <Items key={i} {...part.output} /> : <Working key={i} label="Getting those out" />;
          case "tool-getItemDetails":
            return part.state === "output-available" || part.state === "output-error" ? null : <Working key={i} label="Looking through your closet" />;
          case "tool-showProducts":
            if (part.state === "output-error") return null;
            return part.state === "output-available" ? <Products key={i} products={verifyProducts(part.output.products, found)} /> : <Working key={i} label="Picking the best options" />;
          case `tool-${SEARCH_TOOL}`: {
            const failed = part.state === "output-error" || (part.state === "output-available" && typeof part.output === "object" && part.output !== null && "error" in part.output);
            if (failed) return <p key={i} className="text-muted">Web search isn&apos;t available right now.</p>;
            return part.state === "output-available" ? null : <Working key={i} label="Searching shops" />;
          }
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
              <ItemPhoto item={item} sizes="112px" className="aspect-square rounded-2xl" />
              <span className="mt-1.5 block truncate text-sm font-medium">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Products({ products }: { products: ProductCard[] }) {
  if (products.length === 0) return <p className="text-muted">None of those had a product link I could check.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {products.map((p) => (
        <li key={p.url}>
          <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex gap-3 rounded-2xl border border-line bg-surface p-3.5 hover:border-accent">
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-medium leading-snug">{p.title}</span>
              {p.reason && <span className="mt-1 block text-sm leading-snug text-muted">{p.reason}</span>}
              <span className="mt-1.5 block text-sm">
                {p.price && <span className="font-semibold">{p.price} </span>}
                <span className="font-medium text-accent">{p.store}</span>
              </span>
            </span>
            <LinkIcon className="size-4.5 text-muted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
