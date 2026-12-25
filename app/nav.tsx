"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The app's tab bar. The landing and sign-in pages go without it.
export default function Nav() {
  const path = usePathname();
  if (path === "/" || path === "/login") return null;
  return (
    <nav aria-label="Main">
      <Link href="/home">Home</Link>
      <Link href="/capture">Capture</Link>
      <span aria-disabled="true">Shelf soon</span>
      <span aria-disabled="true">Ask soon</span>
    </nav>
  );
}
