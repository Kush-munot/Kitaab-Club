"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Chrome, Edge and Android offer this; TypeScript does not know it.
type InstallEvent = Event & { prompt: () => Promise<unknown> };
// Offered on Home only, once a visit and twice in all on this browser.
const SHOWN = "install-shown";
const SEEN = "install-seen";
const LIMIT = 2;

export default function InstallPrompt() {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);
  const home = usePathname() === "/home";

  useEffect(() => {
    // Already installed and opened as an app.
    if (window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return;
    // iPhones have no install button a page can press, so they get the steps.
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent));
    const offer = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    const done = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  const offered = Boolean(install) || ios;

  // The events are caught on any page; the popup waits for Home and closes on leaving it.
  useEffect(() => {
    if (!home) return setOpen(false);
    const shown = Number(localStorage.getItem(SHOWN));
    if (!offered || sessionStorage.getItem(SEEN) || shown >= LIMIT) return;
    sessionStorage.setItem(SEEN, "1");
    localStorage.setItem(SHOWN, String(shown + 1));
    setOpen(true);
  }, [home, offered]);

  if (!open || !offered) return null;

  function close() {
    setOpen(false);
  }

  async function add() {
    await install!.prompt();
    close();
  }

  return (
    <aside className="install" aria-label="Install Kitaab Club">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" width={44} height={44} />
      <p>
        <strong>Get the Kitaab Club app</strong>
        {install ? "Opens from your home screen, like any app." : "Tap Share, then Add to Home Screen."}
      </p>
      {install && <button type="button" className="btn" onClick={add}>Install</button>}
      <button type="button" className="chip" onClick={close}>Not now</button>
    </aside>
  );
}
