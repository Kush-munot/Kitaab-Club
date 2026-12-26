"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  Home: "M3 11 12 4l9 7M5 10v10h14V10",
  Capture: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  Shelf: "M5 4v16M10 4v16M15 5l4 15",
  Ask: "M4 5h16v11H10l-5 4v-4H4z",
  Journey: "M6 3v18M6 6h12l-3 3 3 3H6",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

// The app's tab bar. The landing and sign-in pages go without it.
export default function Nav() {
  const path = usePathname();
  if (["/", "/login", "/forgot-password", "/reset-password"].includes(path)) return null;
  return (
    <nav aria-label="Main">
      <Link href="/home" aria-current={path === "/home" ? "page" : undefined}><Icon name="Home" />Home</Link>
      <Link href="/capture" aria-current={path === "/capture" ? "page" : undefined}><Icon name="Capture" />Capture</Link>
      <Link href="/library" aria-current={path === "/library" ? "page" : undefined}><Icon name="Shelf" />Library</Link>
      <Link href="/journey" aria-current={path.startsWith("/journey") ? "page" : undefined}><Icon name="Journey" />Journey</Link>
      <Link href="/ask" aria-current={path === "/ask" ? "page" : undefined}><Icon name="Ask" />Ask</Link>
    </nav>
  );
}
