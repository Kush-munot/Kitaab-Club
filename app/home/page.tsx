import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

// Sample shelf until books are saved to the database.
const books = [
  { title: "Chai & Chapters", color: "#2E4858", info: "12 lines" },
  { title: "Raat ki Diary", color: "#3D2A5A", info: "8 lines" },
  { title: "Bhagavad Gita", color: "#8C3B1F", info: "5 shlok" },
];

export default async function Home() {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <main className="page">
      <header>
        <p className="muted">Namaste</p>
        <h1>Kitaab Club</h1>
      </header>
      <section className="card">
        <h2>Padho. Save karo. Share karo.</h2>
        <p className="muted">Snap a highlighted page and keep the line.</p>
        <Link href="/capture" className="btn">Capture a line</Link>
      </section>
      <h2 className="label">Sample shelf</h2>
      <ul className="shelf">
        {books.map((b) => (
          <li key={b.title}>
            <div className="cover" style={{ background: b.color }}>{b.title}</div>
            <strong>{b.title}</strong>
            <span className="muted">{b.info}</span>
          </li>
        ))}
      </ul>
      <form action="/auth/signout" method="post">
        <p className="muted">Signed in as {user.email}</p>
        <button className="btn ghost">Sign out</button>
      </form>
    </main>
  );
}
