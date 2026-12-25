import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import AuthForm from "../auth-form";
import "./login.css";

export default async function Login() {
  if (await getUser()) redirect("/home");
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
        <Link href="/" className="back">‹ Back</Link>
        <p className="inspire small">Read a page today.<br /><mark>Keep a line forever.</mark></p>
        <AuthForm />
      </section>
    </main>
  );
}
