import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import AuthForm from "../auth-form";
import Shell from "./shell";

export default async function Login() {
  if (await getUser()) redirect("/home");
  return <Shell back="/"><AuthForm /></Shell>;
}
