import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import Shell from "../login/shell";
import ResetForm from "./reset-form";

export default async function Reset() {
  if (!(await getUser())) redirect("/forgot-password");
  return <Shell back="/home"><ResetForm /></Shell>;
}
