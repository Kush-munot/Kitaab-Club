"use client";

import { useEffect, useState } from "react";
import Books from "./books";
import Progress from "./progress";
import Timeline from "./timeline";
import { useJourney } from "./use-journey";

const TABS = ["Progress", "Books", "Timeline"] as const;

export default function Journey() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Progress");
  const [version, setVersion] = useState(0);
  const { data, error } = useJourney(version);

  // The tab is kept in the address, so coming back from a book returns to it.
  useEffect(() => {
    const saved = TABS.find((t) => `#${t.toLowerCase()}` === location.hash);
    if (saved) setTab(saved);
  }, []);

  function open(next: (typeof TABS)[number]) {
    setTab(next);
    history.replaceState(null, "", `#${next.toLowerCase()}`);
  }

  return (
    <main className="page narrow">
      <h1>Your reading journey</h1>
      <div className="tabs">
        {TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => open(t)}>{t}</button>)}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!data && !error && <p className="hint">Loading…</p>}
      {data && tab === "Progress" && <Progress data={data} />}
      {data && tab === "Books" && <Books data={data} onChange={() => setVersion((v) => v + 1)} />}
      {data && tab === "Timeline" && <Timeline data={data} />}
    </main>
  );
}
