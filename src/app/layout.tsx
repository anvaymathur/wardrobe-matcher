import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUserId } from "@/lib/currentUser";
import { readTheme } from "@/lib/theme";
import { getToday } from "@/lib/today";
import { dayNumber } from "@/lib/weekDates";
import { Nav } from "./_components/Nav";
import { Offline } from "./_components/offline/Offline";
import { TimeZoneCookie } from "./_components/TimeZoneCookie";
import { TodayColor } from "./_components/TodayColor";
import { ToastProvider } from "./_components/ui/Toast";
import "./globals.css";

const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Wardrobe", template: "%s · Wardrobe" },
  description: "Keep track of your clothes, what goes with what, and what to wear this week.",
  appleWebApp: { capable: true, title: "Wardrobe", statusBarStyle: "default" },
  icons: { apple: "/apple-icon.png" },
};

const LIGHT = "#ffffff";
const DARK = "#14172e";

const getTheme = async () => readTheme((await cookies()).get("theme")?.value);

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor:
      theme === "auto"
        ? [
            { media: "(prefers-color-scheme: light)", color: LIGHT },
            { media: "(prefers-color-scheme: dark)", color: DARK },
          ]
        : theme === "light"
          ? LIGHT
          : DARK,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [theme, today, userId] = await Promise.all([getTheme(), getToday(), getCurrentUserId()]);
  return (
    <html lang="en" data-theme={theme} data-day={dayNumber(today)} className={`${familjen.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <ToastProvider>
          <main className="flex-1 pb-tabbar pt-[env(safe-area-inset-top)] sm:pb-0 sm:pt-0">
            <Offline userId={userId}>{children}</Offline>
          </main>
          <Nav />
        </ToastProvider>
        <TimeZoneCookie />
        <TodayColor serverToday={today} />
      </body>
    </html>
  );
}
