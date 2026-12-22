export const SWIPE_ACTIONS = { none: "Nothing", favorite: "Favorite", wash: "In the wash", edit: "Edit", delete: "Delete" } as const;
export type SwipeAction = keyof typeof SWIPE_ACTIONS;

export function readSwipeAction(value: string | undefined, fallback: SwipeAction): SwipeAction {
  return value && Object.hasOwn(SWIPE_ACTIONS, value) ? (value as SwipeAction) : fallback;
}

type Jar = { get(name: string): { value: string } | undefined };

/** What swiping a closet item does, from the cookies set in Settings. */
export const readSwipeSettings = (jar: Jar) => ({
  left: readSwipeAction(jar.get("swipeLeft")?.value, "none"),
  right: readSwipeAction(jar.get("swipeRight")?.value, "favorite"),
});
export type SwipeSettings = ReturnType<typeof readSwipeSettings>;
