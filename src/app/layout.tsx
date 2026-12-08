import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diaspora2Local | Simple, transparent payment requests",
  description: "A WhatsApp-first payment assistance platform for Zimbabwe. Check transaction availability and request support."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
