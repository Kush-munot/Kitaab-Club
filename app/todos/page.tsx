import { createClient } from "@/lib/supabase/server";

// Temporary page that checks the database connection.
export default async function Todos() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("todos").select("title");
  return (
    <main className="page">
      <h1>Connection test</h1>
      {error ? <p role="alert">{error.message}</p> : <ul>{data.map((t) => <li key={t.title}>{t.title}</li>)}</ul>}
    </main>
  );
}
