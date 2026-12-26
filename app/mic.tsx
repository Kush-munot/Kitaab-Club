"use client";

import { useEffect, useRef, useState } from "react";

// Records a short clip and returns what was said. Browsers allow this only on https or localhost.
export default function Mic({ onText }: { onText: (text: string) => void }) {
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
  return (
    <>
      <button type="button" className="chip" aria-pressed={state === "recording"} disabled={state === "busy"}
        onClick={() => (state === "recording" ? recorder.current!.stop() : start())}>
        {state === "recording" ? "Stop" : state === "busy" ? "Listening…" : "🎤 Speak"}
      </button>
      {error && <p className="note" role="alert">{error}</p>}
    </>
  );
}
