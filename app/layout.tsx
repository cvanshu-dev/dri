import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dri — Care for every thread",
  description: "Thoughtful dry cleaning and laundry care, with convenient doorstep pickup.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}