import Link from "next/link";
import "./home.css";

// Sample shelf until books are saved to the database.
const books = [
  { title: "Chai & Chapters", color: "#2E4858", info: "12 lines", height: 190 },
  { title: "Raat ki Diary", color: "#3D2A5A", info: "8 lines", height: 174 },
  { title: "Bhagavad Gita", color: "#8C3B1F", info: "5 shlok", height: 200 },
];

const coming = [
  { title: "Ask your library", text: "Describe a feeling, get back a line you saved." },
  { title: "Reading streak", text: "One tap to mark that you read today." },
  { title: "Share cards", text: "Turn a line into a story-sized picture." },
];

export default function HomeView({ email }: { email: string }) {
  return (
    <main className="page home">
      <header>
        <div>
          <p className="muted">Namaste 🙏</p>
          <h1>Your reading corner</h1>
        </div>
        <details className="account">
          <summary aria-label="Account">{email.charAt(0).toUpperCase()}</summary>
          <form action="/auth/signout" method="post">
            <p className="muted">{email}</p>
            <button className="btn ghost">Sign out</button>
          </form>
        </details>
      </header>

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

      <div className="columns">
        <section>
          <h2 className="label">Your shelf <span className="tag">Sample</span></h2>
          <div className="card">
            <ul className="bookshelf">
              {books.map((b) => (
                <li key={b.title}>
                  <div className="cover" style={{ background: b.color, height: b.height }}>{b.title}</div>
                  <span className="muted">{b.info}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <h2 className="label">A line to start with</h2>
          <figure className="card quote">
            <p lang="sa"><mark>कर्मण्येवाधिकारस्ते</mark> <mark>मा फलेषु कदाचन।</mark></p>
            <p className="muted">You have a right to your work, never to its fruits.</p>
            <figcaption>Bhagavad Gita 2.47</figcaption>
          </figure>
        </section>
      </div>

      <h2 className="label">Coming soon</h2>
      <ul className="coming">
        {coming.map((c) => (
          <li key={c.title}>
            <strong>{c.title}</strong>
            <span className="muted">{c.text}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
