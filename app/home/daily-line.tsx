"use client";

import { FormEvent, useEffect, useState } from "react";
import { pushIsOn, pushSupported, startPush, stopPush } from "@/lib/push-client";

// Off until the reader turns it on.
export function DailyLine() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pushSupported()) return setState("unsupported");
    pushIsOn().then((on) => setState(on ? "on" : "off")).catch(() => setState("off"));
  }, []);

  async function toggle() {
    setBusy(true); setError("");
    try {
      if (state === "on") await stopPush();
      else await startPush();
      setState(state === "on" ? "off" : "on");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  if (state === "loading") return null;
  return (
    <div className="daily">
      {state === "unsupported" ? (
        <p>For a daily line on iPhone, add this app to your home screen and open it from there.</p>
      ) : (
        <>
          <button type="button" role="switch" aria-checked={state === "on"} className="chip" disabled={busy} onClick={toggle}>
            Daily line: {state === "on" ? "On" : "Off"}
          </button>
          <p>One of your saved lines, as a notification at 8 am India time.</p>
        </>
      )}
      {error && <p className="note" role="alert">{error}</p>}
    </div>
  );
}

// Signing out also stops this browser's notifications, so the next person does not see your lines.
export function SignOut({ email }: { email: string }) {
  async function signOut(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    await stopPush().catch(() => {});
    form.submit();
  }
  return (
    <form action="/auth/signout" method="post" onSubmit={signOut}>
      <p className="muted">{email}</p>
      <button className="btn ghost">Sign out</button>
    </form>
  );
}
