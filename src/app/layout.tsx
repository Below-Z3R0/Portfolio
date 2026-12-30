import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import { ThemeProvider } from "../components/hooks/themeProvider";
import "./globals.css";
import { BackgroundFX } from "@/components/atoms/BackgroundFX";
import { domAnimation, LazyMotion } from "../components/animations/Animations";
import { SITE_URL } from "../services/env";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Emmanuel Centeno — Desarrollador Full Stack",
    template: "%s · Emmanuel Centeno",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // `x-lang` lo pone src/proxy.ts a partir de ?lang (fallback: es)
  const lang = (await headers()).get("x-lang") === "en" ? "en" : "es";

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth scrollbar-thumb-accent scrollbar-thin scrollbar-gutter-stable`}
      suppressHydrationWarning
    >
      <body className="min-h-full text-[18px] leading-[145%] tracking-[0.18px] zoom-110 text-foreground bg-background font-display">
        <ThemeProvider
          attribute="class"
          defaultTheme="rosepine-dark"
          enableSystem={false}
          themes={["light", "dark", "rosepine-dark", "rosepine-light"]}
          disableTransitionOnChange
        >
          <LazyMotion features={domAnimation} strict>
            <BackgroundFX />
            {children}
          </LazyMotion>
        </ThemeProvider>
      </body>
    </html>
  );
}
