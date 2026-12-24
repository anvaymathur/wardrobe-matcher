export const THEMES = { auto: "Auto", light: "Light", dark: "Dark" } as const;
export type Theme = keyof typeof THEMES;

/** What they chose in Settings. "Auto" follows the phone. */
export const readTheme = (value: string | undefined): Theme => (value === "light" || value === "dark" ? value : "auto");
