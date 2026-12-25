import Link from "next/link";
import "./login.css";

// The two-panel frame shared by the sign-in and password pages.
export default function Shell({ back, children }: { back: string; children: React.ReactNode }) {
  return (
    <main className="login">
      <aside>
        <Link href="/" className="brand">Kitaab Club</Link>
        <p className="inspire">Read a page today.<br /><mark>Keep a line forever.</mark></p>
        <blockquote>
          <p lang="sa"><mark>कर्मण्येवाधिकारस्ते</mark> <mark>मा फलेषु कदाचन।</mark></p>
          <footer>Bhagavad Gita 2.47</footer>
        </blockquote>
        <p className="tagline">Padho. Save karo. Share karo.</p>
      </aside>
      <section>
        <Link href={back} className="back">‹ Back</Link>
        <p className="inspire small">Read a page today.<br /><mark>Keep a line forever.</mark></p>
        {children}
      </section>
    </main>
  );
}
