import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { ProgressProvider } from "@/lib/progress";
import { Nav } from "@/components/Nav";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "AmbuBambu · LPA leren",
  description: "Leer het Landelijk Protocol Ambulancezorg met flashcards, quizzen en casussen.",
};

export const viewport: Viewport = {
  themeColor: "#1f479d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={outfit.variable}>
      <body className="min-h-screen font-sans antialiased">
        <ProgressProvider>
          <Nav />
          <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 sm:pb-12">{children}</main>
        </ProgressProvider>
      </body>
    </html>
  );
}
