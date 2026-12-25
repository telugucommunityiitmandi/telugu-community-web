import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Telugu, Playfair_Display } from "next/font/google";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import SmoothScroll from "@/components/layout/SmoothScroll";
import { site } from "@/config/site";
import { DemoViewerProvider } from "@/lib/demo/viewer";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["600", "800"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const notoTelugu = Noto_Sans_Telugu({
  variable: "--font-telugu",
  subsets: ["telugu"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: `${site.name} | ${site.subtitle}`,
  description: "Celebrating Telugu culture and community at IIT Mandi.",
};

export const viewport: Viewport = { colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable} ${notoTelugu.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <DemoViewerProvider>
          <SmoothScroll>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </SmoothScroll>
        </DemoViewerProvider>
      </body>
    </html>
  );
}
