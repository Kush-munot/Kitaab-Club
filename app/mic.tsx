"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./action";

// Records a short clip and returns what was said. Browsers allow this only on https or localhost.
// `round` is an icon button that records on a full screen, for the Ask bar. The others are for takeaways, which come back tidied.
// `action` sits in a row of buttons. `verbatim` keeps the words as said, for a line from a book.
export default function Mic({ onText, round, action, verbatim }: { onText: (text: string) => void; round?: boolean; action?: boolean; verbatim?: boolean }) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "recording" | "busy">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setSupported(!!navigator.mediaDevices?.getUserMedia);
    return () => recorder.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  async function start() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      rec.ondataavailable = (e) => chunks.push(e.data);
      // Sarvam's short-audio endpoint takes up to 30 seconds.
      const limit = setTimeout(() => rec.state === "recording" && rec.stop(), 28_000);
      rec.onstop = async () => {
        clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        setState("busy");
        const form = new FormData();
        form.set("file", new Blob(chunks, { type: rec.mimeType.split(";")[0] }), "speech");
        if (!round && !verbatim) form.set("clean", "1");
        const reply = await fetch("/api/transcribe", { method: "POST", body: form }).then((r) => r.json()).catch(() => ({ error: "No connection." }));
        if (reply.error) setError(reply.error);
        else if (reply.text) onText(reply.text);
        else setError("Nothing was heard. Try again.");
        setState("idle");
      };
      rec.start();
      setState("recording");
    } catch {
      setError("The microphone is not available.");
    }
  }

  if (!supported) return null;
  const toggle = () => (state === "recording" ? recorder.current!.stop() : start());
  if (round) return (
    <>
      <button type="button" className="round" aria-label="Speak your question" onClick={toggle}><Icon name="mic" /></button>
      {state !== "idle" && (
        <div className="recording" role="dialog" aria-label="Recording">
          <p role="status">{state === "recording" ? "Listening · speak your language" : "Working out what you said…"}</p>
          <div className="waves" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}</div>
          <button type="button" className="stop" autoFocus disabled={state === "busy"} aria-label="Stop and ask" onClick={toggle}><Icon name="mic" /></button>
          <p>Tap to stop. Up to 30 seconds.</p>
        </div>
      )}
      {error && <p className="note mic-error" role="alert">{error}</p>}
    </>
  );
  return (
    <>
      <button type="button" className={action ? "action" : "chip iconed"} aria-pressed={state === "recording"} disabled={state === "busy"}
        onClick={toggle}>
        <Icon name={state === "recording" ? "stop" : "mic"} />
        {state === "recording" ? "Stop" : state === "busy" ? "Listening…" : "Speak"}
      </button>
      {error && <p className="note" role="alert">{error}</p>}
    </>
  );
}
