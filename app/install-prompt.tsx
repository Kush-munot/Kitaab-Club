"use client";

import { useEffect, useState } from "react";

// Chrome, Edge and Android offer this; TypeScript does not know it.
type InstallEvent = Event & { prompt: () => Promise<unknown> };
// "Not now" lasts until the app is opened again.
const HIDDEN = "install-hidden";

export default function InstallPrompt() {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    // Already installed and opened as an app, or turned away this visit.
    if (window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return;
    if (sessionStorage.getItem(HIDDEN)) return;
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

  if (!install && !ios) return null;

  function close() {
    sessionStorage.setItem(HIDDEN, "1");
    setInstall(null);
    setIos(false);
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
