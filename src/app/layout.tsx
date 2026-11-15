import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TARS | Traffic Administration and Regulation System",
  description: "Traffic enforcement operations platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
