import type { Metadata } from "next";
import { AlertProvider } from "@/components/alert-provider";
import { BackendHealthProvider } from "@/components/backend-health";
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
      <body>
        <BackendHealthProvider>
          <AlertProvider>{children}</AlertProvider>
        </BackendHealthProvider>
      </body>
    </html>
  );
}
