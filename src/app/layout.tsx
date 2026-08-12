import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getPreferences } from "@/features/settings/queries";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OpsDay — CloudOps schedule tracker",
  description:
    "Plan the day, track ops and personal tasks, and record a daily log.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafafa",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const preferences = await getPreferences();

  return (
    <html
      lang="en"
      className={cn(
        inter.variable,
        plexMono.variable,
        preferences.theme === "dark" && "dark",
      )}
    >
      <body className="min-h-dvh antialiased">
        <TooltipProvider delayDuration={250}>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  "!rounded-[10px] !border !border-line !bg-panel !text-ink !font-sans !text-[14px] !shadow-lg",
                description: "!text-muted",
              },
            }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
