import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import "./landing.css";

const steps = [
  { title: "Snap the page", text: "Photograph a page from your physical book. A marker line is picked up for you, or trace it with your finger." },
  { title: "Get the words", text: "Only the highlighted part is read, in English, Hindi or Sanskrit. Fix anything before you keep it." },
  { title: "Come back to it", text: "Your lines stay with their book, ready to find and share.", soon: true },
];

const coming = [
  { title: "Ask your library", text: "“I'm nervous about my new job. What did I save?”" },
  { title: "Reading streak", text: "One tap to mark that you read today." },
  { title: "Share cards", text: "Your favourite line as a story-sized picture, word for word." },
];

export default async function Landing() {
  const user = await getUser();
  const cta = <Link href={user ? "/home" : "/login"} className="btn">{user ? "Open my shelf" : "Try now"}</Link>;

  return (
    <main className="page landing">
      <header>
        <strong>Kitaab Club</strong>
        {!user && <Link href="/login">Sign in</Link>}
      </header>

      <section className="hero">
        <div>
          <p className="tagline">Padho. Save karo. Share karo.</p>
          <h1>Keep the lines you love from real books.</h1>
          <p className="muted">You underline something, photograph it, and never find it again. Kitaab Club turns that photo into words you can keep.</p>
          {cta}
        </div>
        <figure className="leaf">
          <p lang="sa"><mark>कर्मण्येवाधिकारस्ते</mark> <mark>मा फलेषु कदाचन।</mark></p>
          <p><mark>You have a right to your work,</mark> <mark>never to its fruits.</mark></p>
          <figcaption>Bhagavad Gita 2.47</figcaption>
        </figure>
      </section>

      <h2>How it works</h2>
      <ol className="grid">
        {steps.map((s) => (
          <li key={s.title} className="card">
            <h3>{s.title}{s.soon && <span className="soon">Soon</span>}</h3>
            <p className="muted">{s.text}</p>
          </li>
        ))}
      </ol>

      <h2>On the way</h2>
      <ul className="grid">
        {coming.map((c) => (
          <li key={c.title} className="card">
            <h3>{c.title}<span className="soon">Soon</span></h3>
            <p className="muted">{c.text}</p>
          </li>
        ))}
      </ul>

      <section className="closing">
        <h2>Start with the line you read last.</h2>
        {cta}
      </section>
    </main>
  );
}
