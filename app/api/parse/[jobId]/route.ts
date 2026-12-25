import { sarvam, textOf } from "@/lib/sarvam";
import { getUser } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ jobId: string }> }) {
  if (!(await getUser())) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const { jobId } = await params;
  if (!/^[\w-]{6,100}$/.test(jobId)) return Response.json({ error: "Bad job id." }, { status: 400 });
  try {
    const { status } = await sarvam(`/${jobId}/status`);
    if (status === "failed" || status === "rejected")
      return Response.json({ error: "Sarvam could not read this image. Try a sharper photo." }, { status: 502 });
    if (status !== "completed" && status !== "partially_completed") return Response.json({ done: false });
    const results = await sarvam(`/${jobId}/results`);
    const text = textOf(results);
    if (!text && process.env.NODE_ENV !== "production") console.log("No text found in results:", JSON.stringify(results).slice(0, 2000));
    return Response.json({ done: true, text });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
