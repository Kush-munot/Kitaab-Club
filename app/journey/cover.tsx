import { JourneyBook } from "@/lib/journey";

const COLOURS = ["var(--red)", "#1F5C47", "#23366B", "#7A4E00"];

// A small drawn book cover.
export default function Cover({ book }: { book: JourneyBook }) {
  return <span className="mini-cover" style={{ background: COLOURS[book.colour % COLOURS.length] }} aria-hidden="true">{book.title}</span>;
}
