import Shell from "../login/shell";
import ForgotForm from "./forgot-form";

export default async function Forgot({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return <Shell back="/login"><ForgotForm expired={!!expired} /></Shell>;
}
