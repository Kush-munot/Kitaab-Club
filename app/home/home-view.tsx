import Link from "next/link";
import "./home.css";
import { Line, cite } from "@/lib/books";
import ReadToday from "./read-today";
import DeleteAccount from "./delete-account";

const colors = ["#2E4858", "#3D2A5A", "#8C3B1F"];

type Props = { email: string; books: { id: string; title: string; count: number }[]; line: Line | null };

export default function HomeView({ email, books, line }: Props) {
  return (
    <main className="page home">
      <header>
        <div>
          <p className="muted">Namaste 🙏</p>
          <h1>Your reading corner</h1>
        </div>
        <details className="account">
          <summary aria-label="Account">{email.charAt(0).toUpperCase()}</summary>
          <div className="panel">
            <form action="/auth/signout" method="post">
              <p className="muted">{email}</p>
              <button className="btn ghost">Sign out</button>
            </form>
            <DeleteAccount />
          </div>
        </details>
      </header>

      <ReadToday />

      <section>
        <h2 className="label">{line ? "Today’s line" : "A line to start with"}</h2>
        <figure className="card quote">
          {line ? (
            <>
              <p dir="auto">{line.body}</p>
              <figcaption>{cite(line)}</figcaption>
            </>
          ) : (
            <>
              <p lang="sa"><mark>कर्मण्येवाधिकारस्ते</mark> <mark>मा फलेषु कदाचन।</mark></p>
              <p className="muted">You have a right to your work, never to its fruits.</p>
              <figcaption>Bhagavad Gita 2.47</figcaption>
            </>
          )}
        </figure>
      </section>

      <section className="hero-card">
        <div>
          <h2>Found a line worth keeping?</h2>
          <p>Photograph the page, mark the words, and get them as text.</p>
          <Link href="/capture" className="btn">Capture a line</Link>
        </div>
        <ol>
          <li><span>1</span>Snap the page</li>
          <li><span>2</span>Highlight the line</li>
          <li><span>3</span>Read it as text</li>
        </ol>
      </section>

      <section>
        <h2 className="label">Your shelf</h2>
        <div className="card">
          {books.length === 0 ? (
            <p>Your books appear here when you save a line.</p>
          ) : (
            <ul className="bookshelf">
              {books.map((b, i) => (
                <li key={b.id}>
                  <div className="cover" style={{ background: colors[i], height: 190 - (i % 2) * 16 }}>{b.title}</div>
                  <span className="muted">{b.count} {b.count === 1 ? "line" : "lines"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
