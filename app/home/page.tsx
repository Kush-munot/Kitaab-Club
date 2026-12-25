import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import HomeView from "./home-view";

export default async function Home() {
  const user = await getUser();
  if (!user) redirect("/login");
  return <HomeView email={String(user.email ?? "")} />;
}
