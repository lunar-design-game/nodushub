import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NodusHub — Build without boundaries",
  description: "Your connected development workspace. Plan, build, collaborate, and ship software with NodusHub.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
