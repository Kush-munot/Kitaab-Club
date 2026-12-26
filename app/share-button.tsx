"use client";

import { useRef, useState } from "react";
import { ai } from "@/lib/books";
import { drawCard } from "@/lib/share-image";
import Action from "./action";

export default function ShareButton({ text, source, icon }: { text: string; source: string; icon?: boolean }) {
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  async function open() {
    const file = new File([await drawCard(text, source)], "kitaab-club.png", { type: "image/png" });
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
      {icon ? <Action icon="share" label="Share" onClick={open} /> : <button className="chip" onClick={open}>Share</button>}
      <dialog ref={dialog} className="share" onClose={close}>
        {card && (
          <div className="stack">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.url} alt="Share card preview" />
            <label className="field">Caption (optional)
              <textarea ref={box} rows={2} value={caption} onChange={(e) => { setCaption(e.target.value); setCopied(false); }} />
            </label>
            <button className="chip" disabled={busy} onClick={suggest}>{busy ? "Thinking…" : "Suggest a caption"}</button>
            {caption && <button className="chip" onClick={copy}>{copied ? "Copied ✓" : "Copy caption"}</button>}
            {navigator.canShare?.({ files: [card.file] }) && (
              <button className="btn" onClick={() => navigator.share({ files: [card.file], text: caption }).catch(() => {})}>Share</button>
            )}
            <a className="btn ghost" href={card.url} download="kitaab-club.png">Download image</a>
            <button className="chip" onClick={() => dialog.current!.close()}>Close</button>
          </div>
        )}
      </dialog>
    </>
  );
}
