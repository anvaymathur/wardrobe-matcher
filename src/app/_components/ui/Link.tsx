import NextLink from "next/link";
import type { ComponentProps } from "react";

/** A link that isn't loaded ahead. A tap shows the phone's copy at once anyway
 * (`Going` in offline/Offline.tsx), and a full closet has a lot of links. The
 * tabs do load ahead, for phones without a copy yet. */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
