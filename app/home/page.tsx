import { redirect } from "next/navigation";
import { LINE_COLUMNS, Line, today } from "@/lib/books";
import { createClient, getUser } from "@/lib/supabase/server";
import HomeView from "./home-view";

export default async function Home() {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const [books, total] = await Promise.all([
    supabase.from("books").select("id, title, lines(count)").order("created_at", { ascending: false }).limit(3),
    supabase.from("lines").select("id", { count: "exact", head: true }),
  ]);
  // The same line all day, a different one tomorrow, from the whole library.
  let line: Line | null = null;
  if (total.count) {
    const at = Math.floor(Date.parse(today()) / 86_400_000) % total.count;
    const { data } = await supabase.from("lines").select(LINE_COLUMNS).order("created_at").order("id").range(at, at);
    line = (data?.[0] ?? null) as unknown as Line | null;
  }

  return (
    <HomeView
      email={String(user.email ?? "")}
      books={(books.data ?? []).map((b) => ({ id: b.id, title: b.title, count: b.lines[0]?.count ?? 0 }))}
      line={line}
    />
  );
}
