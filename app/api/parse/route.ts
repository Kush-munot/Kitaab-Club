import { sarvam } from "@/lib/sarvam";
import { createClient, getUser } from "@/lib/supabase/server";

const LANGUAGES = new Set(["en-IN", "hi-IN", "sa-IN"]);

export async function POST(request: Request) {
  // Sarvam calls cost credits, so only signed-in users may make them.
  if (!(await getUser())) return Response.json({ error: "Sign in on the home page to read your lines." }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  const language = String(form.get("language"));
  if (!(file instanceof File) || file.size > 5_000_000 || !["image/jpeg", "image/png"].includes(file.type))
    return Response.json({ error: "Send one JPEG or PNG under 5 MB." }, { status: 400 });
  if (!LANGUAGES.has(language)) return Response.json({ error: "Unknown language." }, { status: 400 });

  const supabase = await createClient();
  const { data: allowed, error: limitError } = await supabase.rpc("claim_scan");
  if (limitError) return Response.json({ error: "Could not check today's scan limit. Try again." }, { status: 503 });
  if (!allowed) return Response.json({ error: "Today's scan limit is used up. Try again tomorrow." }, { status: 429 });

  const body = new FormData();
  body.set("file", file, "highlight.jpg");
  body.set("language", language);
  body.set("output_format", "md");
  try {
    const job = await sarvam("/parse", { method: "POST", body });
    return Response.json({ jobId: job.job_id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
