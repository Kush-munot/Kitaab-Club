import type { Metadata, Viewport } from "next";
import "@fontsource/quicksand/500.css";
import "@fontsource/quicksand/700.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "./globals.css";
import Nav from "./nav";
import InstallPrompt from "./install-prompt";

export const metadata: Metadata = {
  title: "Kitaab Club",
  description: "Save the lines you love from physical books.",
  icons: { apple: "/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#F1EFE3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        {children}
        <InstallPrompt />
      </body>
    </html>
  );
}
