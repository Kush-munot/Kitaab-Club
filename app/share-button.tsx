"use client";

import { ReactNode, useRef, useState } from "react";
import { ai } from "@/lib/books";
import { drawCard } from "@/lib/share-image";
import Action, { Icon } from "./action";

type Props = {
  text: string; source: string; icon?: boolean;
  // A custom trigger, and a custom picture in place of the quote card.
  children?: ReactNode; className?: string; label?: string; draw?: () => Promise<Blob>;
};

export default function ShareButton({ text, source, icon, children, className, label, draw }: Props) {
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  async function open() {
    const file = new File([await (draw ? draw() : drawCard(text, source))], "kitaab-club.png", { type: "image/png" });
    setCard({ url: URL.createObjectURL(file), file });
    dialog.current!.showModal();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption);
    } catch {
      // The clipboard API is missing on plain http, such as a phone testing over Wi-Fi.
      box.current!.select();
      if (!document.execCommand("copy")) return alert("Could not copy. Select the caption and copy it yourself.");
    }
    setCopied(true);
  }

  function close() {
    setCopied(false);
    if (card) URL.revokeObjectURL(card.url);
    setCard(null);
  }

  async function suggest() {
    setBusy(true);
    try {
      setCaption((await ai<{ caption: string }>({ action: "caption", text: text.slice(0, 4000) })).caption);
      setCopied(false);
    } catch (e) {
      alert((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      {children ? <button type="button" className={className} aria-label={label} onClick={open}>{children}</button>
        : icon ? <Action icon="share" label="Share" onClick={open} /> : <button className="chip" onClick={open}>Share</button>}
      <dialog ref={dialog} className="share" onClose={close}>
        {card && (
          <div className="stack">
            <button type="button" className="close" aria-label="Close" onClick={() => dialog.current!.close()}><Icon name="close" /></button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.url} alt="Share card preview" />
            <label className="field">Caption (optional)
              <textarea ref={box} rows={2} value={caption} onChange={(e) => { setCaption(e.target.value); setCopied(false); }} />
            </label>
            <div className="actions spread">
              <Action icon="suggest" label={busy ? "Thinking…" : "Suggest"} disabled={busy} onClick={suggest} />
              <Action icon={copied ? "copied" : "copy"} label={copied ? "Copied" : "Copy"} disabled={!caption} onClick={copy} />
              <a className="action" href={card.url} download="kitaab-club.png"><Icon name="download" />Download</a>
              {navigator.canShare?.({ files: [card.file] }) && (
                <Action icon="share" label="Share" className="primary" onClick={() => navigator.share({ files: [card.file], text: caption }).catch(() => {})} />
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
