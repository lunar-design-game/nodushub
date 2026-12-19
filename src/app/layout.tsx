import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NodusHub — Developer Cloud",
  description: "One workspace to build, ship, and scale software.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
