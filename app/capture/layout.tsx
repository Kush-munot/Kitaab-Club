import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export default async function CaptureLayout({ children }: { children: React.ReactNode }) {
  if (!(await getUser())) redirect("/login");
  return children;
}
