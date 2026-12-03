import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { brand } from "@/lib/brand";

const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--font-dm-sans" });
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: `${brand.name}: ${brand.tagline}`,
  description: brand.description,
};

// The product is designed in light colours only. Declaring that stops the browser, or its dark mode, from restyling
// the page or its native controls (the date picker), which would put dark text on white cards.
export const viewport: Viewport = { colorScheme: "light", themeColor: "#f7f4ec" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
