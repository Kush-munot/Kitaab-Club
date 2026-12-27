"use client";

import Link from "next/link";
import { MouseEvent, ReactNode, TouchEvent, useRef, useState } from "react";
import { Icon } from "../action";
import ShareButton from "../share-button";

export type Slide = { tone: string; kicker: string; body: ReactNode; share?: { text: string; source: string } };

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function Stats({ items }: { items: [number | string, string][] }) {
  return <dl className="stats">{items.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

// The full-screen slides of a wrap.
export default function Story({ slides, close = "/journey" }: { slides: Slide[]; close?: string }) {
  const [at, setAt] = useState(0);
  const touch = useRef(0);
  const slide = slides[Math.min(at, slides.length - 1)];
  const go = (n: number) => setAt(Math.min(slides.length - 1, Math.max(0, n)));
  // Controls and the share dialog keep their own taps and swipes.
  const onControl = (target: EventTarget) => !!(target as Element).closest("a, button, select, label, dialog");
  const swipe = (e: TouchEvent) => {
    const moved = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(moved) > 60 && !onControl(e.target)) go(at + (moved < 0 ? 1 : -1));
  };
  // As in stories: the left third goes back, the rest goes on.
  const tap = (e: MouseEvent) => {
    if (!onControl(e.target)) go(at + (e.clientX < window.innerWidth / 3 ? -1 : 1));
  };

  return (
    <main className={`story ${slide.tone}`} onClick={tap} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={swipe}>
      <div className="story-inner">
        <div className="bars" aria-label={`Slide ${at + 1} of ${slides.length}`}>
          {slides.map((_, i) => <span key={i} className={i <= at ? "seen" : ""} />)}
        </div>
        <div className="between">
          <p className="kicker">{slide.kicker}</p>
          <div className="story-tools">
            {slide.share && (
              <ShareButton key={at} text={slide.share.text} source={slide.share.source} className="story-icon" label="Share this">
                <Icon name="share" />
              </ShareButton>
            )}
            <Link href={close} className="story-icon" aria-label="Close"><Icon name="close" /></Link>
          </div>
        </div>
        <div className="story-body" aria-live="polite">{slide.body}</div>
        {/* Hidden until focused, for keyboards and screen readers. */}
        {slides.length > 1 && (
          <div className="row">
            <button className="story-key" onClick={() => go(at - 1)}>Previous slide</button>
            <button className="story-key" onClick={() => go(at + 1)}>Next slide</button>
          </div>
        )}
      </div>
    </main>
  );
}
