import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUserId } from "@/lib/currentUser";
import { Nav } from "./_components/Nav";
import { Offline } from "./_components/offline/Offline";
import { TimeZoneCookie } from "./_components/TimeZoneCookie";
import { ToastProvider } from "./_components/ui/Toast";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Wardrobe", template: "%s · Wardrobe" },
  description: "Keep track of your clothes, what goes with what, and what to wear this week.",
  appleWebApp: { capable: true, title: "Wardrobe", statusBarStyle: "default" },
  icons: { apple: "/apple-icon.png" },
};

const getTheme = async () => ((await cookies()).get("theme")?.value === "light" ? "light" : "dark");

export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: (await getTheme()) === "light" ? "#f5f7fa" : "#0f131a",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={await getTheme()} className={`${geist.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <ToastProvider>
          <main className="flex-1 pb-tabbar pt-[env(safe-area-inset-top)] sm:pb-0 sm:pt-0">
            <Offline userId={await getCurrentUserId()}>{children}</Offline>
          </main>
          <Nav />
        </ToastProvider>
        <TimeZoneCookie />
      </body>
    </html>
  );
}
