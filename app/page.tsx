import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import "./landing.css";

const steps = [
  { title: "Snap the page", text: "Photograph a page from your physical book. A marker line is picked up for you, or trace it with your finger. No photo? Type or speak the line." },
  { title: "Get the words", text: "Only the highlighted part is read, in English or any of 22 Indian languages. Fix any word afterwards." },
  { title: "Come back to it", text: "Your lines stay with their book, ready to find and share." },
];

const modes = [
  { title: "See", text: "Photograph a page. The highlighted lines become text, whatever the script." },
  { title: "Speak", text: "Ask by voice: “I'm nervous about my new job. What did I save?”" },
  { title: "Listen", text: "Hear a line read aloud in 11 languages." },
  { title: "Translate", text: "Turn a line into another Indian language or English in one tap." },
];

const more = [
  { title: "Ask your library", text: "Say what is on your mind and get your own saved lines back." },
  { title: "Reading journey", text: "Streaks, badges and wraps for your week, month, year and every book you finish." },
  { title: "Share cards", text: "Your favourite line as a story-sized picture, word for word." },
  { title: "Word meanings", text: "Tap a word to see what it means in that line, in your language." },
  { title: "A line a day", text: "Add the app to your phone and, if you like, get one of your own lines each morning." },
  { title: "Yours to keep", text: "Export your lines or a full backup, and delete your account whenever you want." },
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
          <h1>Keep the lines you love from real books, in your language.</h1>
          <p className="muted">You underline something, photograph it, and never find it again. Kitaab Club turns that photo into words you can keep.</p>
          {cta}
        </div>
        <figure className="leaf">
          <p lang="sa"><mark>कर्मण्येवाधिकारस्ते</mark> <mark>मा फलेषु कदाचन।</mark></p>
          <p><mark>You have a right to your work,</mark> <mark>never to its fruits.</mark></p>
          <figcaption>Bhagavad Gita 2.47</figcaption>
        </figure>
      </section>

      <h2>Multimodal, for Indian languages</h2>
      <p className="muted">Snap it, say it, hear it. English and 22 Indian languages, powered by Sarvam.</p>
      <p className="scripts" lang="mul">हिन्दी · বাংলা · தமிழ் · తెలుగు · मराठी · ગુજરાતી · ಕನ್ನಡ · മലയാളം · ਪੰਜਾਬੀ · ଓଡ଼ିଆ · اردو · संस्कृतम्</p>
      <ul className="grid">
        {modes.map((m) => (
          <li key={m.title} className="card">
            <h3>{m.title}</h3>
            <p className="muted">{m.text}</p>
          </li>
        ))}
      </ul>

      <h2>How it works</h2>
      <ol className="grid">
        {steps.map((s) => (
          <li key={s.title} className="card">
            <h3>{s.title}</h3>
            <p className="muted">{s.text}</p>
          </li>
        ))}
      </ol>

      <h2>And then</h2>
      <ul className="grid">
        {more.map((c) => (
          <li key={c.title} className="card">
            <h3>{c.title}</h3>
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
