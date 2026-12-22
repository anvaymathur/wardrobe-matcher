"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { startChatThread } from "@/lib/actions/stylist";
import { LIMITS } from "@/lib/ai/models";
import type { StylistUIMessage } from "@/lib/ai/stylistChat";
import type { ItemSummary } from "@/lib/types";
import { AssistantMessage, UserMessage, Working } from "./ChatMessage";
import { ItemPhoto } from "./ItemPhoto";
import { useLocal, useOnline } from "./offline/useLocal";
import { ItemPicker } from "./ItemPicker";
import { CloseIcon, HangerIcon } from "./ui/icons";
import { Sheet } from "./ui/Sheet";
import { button, panel } from "./ui/styles";

const MAX_TAGS = 4;

// History lives on the server, so only the newest message is sent.
const transport = new DefaultChatTransport<StylistUIMessage>({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ messages, body }) => ({ body: { id: body?.id, message: messages.at(-1) } }),
});

const STARTERS = [
  { text: "What goes with this?", needsTag: true },
  { text: "Put together an outfit for a dinner date", needsTag: false },
  { text: "What's my closet missing?", needsTag: false },
  { text: "Find a hoodie under $60 that goes with this", needsTag: true },
];

/** Chat with the stylist. The chat is only created once a message is sent. */
export function StylistChat({
  threadId,
  initialMessages,
  items,
  initialTagIds = [],
}: {
  threadId: string | null;
  initialMessages: StylistUIMessage[];
  items: ItemSummary[];
  initialTagIds?: string[];
}) {
  const thread = useRef(threadId);
  const { messages, sendMessage, status, error, stop, clearError } = useChat<StylistUIMessage>({
    id: threadId ?? undefined,
    messages: initialMessages,
    transport,
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  const [input, setInput] = useState("");
  const [tagIds, setTagIds] = useState(() => initialTagIds.filter((id) => byId.has(id)));
  const [picking, setPicking] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const online = useOnline();
  const kept = useLocal((l) => l.showing); // a copy from the phone, to read
  const busy = starting || status === "submitted" || status === "streaming";
  const full = messages.length >= LIMITS.maxThreadMessages;
  const tooLong = input.length > LIMITS.maxMessageChars;

  // Follow the reply as it arrives, unless the reader has scrolled up.
  const end = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  useEffect(() => {
    const onScroll = () => {
      const { scrollHeight } = document.documentElement;
      following.current = window.scrollY + window.innerHeight > scrollHeight - 160;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (messages.length && following.current) end.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy || full || tooLong || !online) return;
    setStartError(null);
    clearError();

    if (!thread.current) {
      setStarting(true);
      const created = await startChatThread().catch(() => null);
      setStarting(false);
      if (!created?.ok) return setStartError(created?.error ?? "The chat couldn't start. Check your connection.");
      thread.current = created.data.id;
      window.history.replaceState(null, "", `/assistant/${created.data.id}`);
    }
    following.current = true;
    setInput("");
    setTagIds([]);
    await sendMessage({ text, metadata: { taggedItemIds: tagIds } }, { body: { id: thread.current } });
  };

  const toggleTag = (id: string) =>
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : prev.length < MAX_TAGS ? [...prev, id] : prev));

  const start = (starter: (typeof STARTERS)[number]) => {
    setInput(starter.text);
    if (starter.needsTag && tagIds.length === 0 && items.length > 0) setPicking(true);
    else textarea.current?.focus();
  };

  return (
    <div className="flex min-h-[calc(100dvh-13rem)] flex-col gap-5">
      {messages.length === 0 && (
        <div>
          <p className="max-w-prose text-muted">Ask what to wear, what goes with something you own, or what to buy next. Add items from your closet so the stylist knows which ones you mean.</p>
          <p className="mt-2 max-w-prose text-sm text-muted">
            It runs on free AI from Google, who may review messages and photos.{" "}
            <Link href="/settings" className="font-medium text-accent">
              Keep photos private
            </Link>
          </p>
          <ul className="mt-4 flex flex-col items-start gap-2">
            {STARTERS.map((s) => (
              <li key={s.text}>
                <button type="button" onClick={() => start(s)} className={`${button("soft")} whitespace-normal text-left`}>
                  {s.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ol className="flex flex-1 flex-col gap-5" aria-live="polite">
        {messages.map((m) => (
          <li key={m.id} className="flex flex-col">
            {m.role === "user" ? <UserMessage message={m} byId={byId} /> : <AssistantMessage message={m} />}
          </li>
        ))}
        {(starting || status === "submitted") && (
          <li>
            <Working label="Thinking" />
          </li>
        )}
      </ol>

      {(error || startError) && (
        <p role="alert" className="font-medium text-danger">
          {startError ?? (error?.message || "The stylist couldn't answer. Please try again.")}
        </p>
      )}

      {kept ? (
        <div className={`${panel} flex min-h-14 items-center justify-between gap-3 p-3 pl-4`}>
          <p>{online ? "You're back online." : "The stylist needs a connection."}</p>
          {online && (
            <button type="button" onClick={() => window.location.reload()} className={button("stylist", "sm")}>
              Carry on
            </button>
          )}
        </div>
      ) : full ? (
        <div className={`${panel} flex items-center justify-between gap-3 p-3 pl-4`}>
          <p>This chat is full.</p>
          <Link href="/assistant/new" className={button("primary", "sm")}>
            Start a new one
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className={`${panel} sticky bottom-[calc(var(--spacing-tabbar)+0.75rem)] z-20 p-2 shadow-lg focus-within:border-accent sm:bottom-4`}
        >
          {tagIds.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pb-1">
              {tagIds.map((id) => {
                const item = byId.get(id)!;
                return (
                  <li key={id}>
                    <button type="button" onClick={() => toggleTag(id)} aria-label={`Remove ${item.name}`} className="flex items-center gap-2 rounded-xl bg-raised p-1 pr-2 text-sm font-medium">
                      <ItemPhoto item={item} tiny sizes="96px" className="size-8 rounded-lg" />
                      <span className="max-w-32 truncate">{item.name}</span>
                      <CloseIcon className="size-3.5 text-muted" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <textarea
            ref={textarea}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            aria-label="Message the stylist"
            placeholder={online ? "Ask the stylist" : "The stylist needs a connection"}
            className="field-sizing-content block max-h-40 w-full resize-none bg-transparent px-2 py-2 outline-none placeholder:text-muted/70"
          />
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setPicking(true)} disabled={items.length === 0} className={button("quiet", "sm")}>
              <HangerIcon className="size-4.5" /> Add from closet
            </button>
            <div className="flex items-center gap-3">
              {input.length > LIMITS.maxMessageChars * 0.8 && (
                <span className={`text-sm ${tooLong ? "text-danger" : "text-muted"}`}>
                  {input.length}/{LIMITS.maxMessageChars}
                </span>
              )}
              {status === "streaming" ? (
                <button type="button" onClick={() => void stop()} className={button("soft", "sm")}>
                  Stop
                </button>
              ) : (
                <button type="submit" disabled={busy || !online || !input.trim() || tooLong} className={button("stylist", "sm")}>
                  Send
                </button>
              )}
            </div>
          </div>
        </form>
      )}
      <div ref={end} className="-mt-5 scroll-mb-40" />

      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Add from closet"
        footer={
          <button type="button" onClick={() => setPicking(false)} className={`${button()} w-full`}>
            {tagIds.length ? `Add ${tagIds.length} ${tagIds.length === 1 ? "item" : "items"}` : "Done"}
          </button>
        }
      >
        <p className="mb-4 text-sm text-muted">Up to {MAX_TAGS}.</p>
        <ItemPicker items={items} selected={tagIds} onToggle={toggleTag} />
      </Sheet>
    </div>
  );
}
