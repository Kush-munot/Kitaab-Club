import { sarvamClient } from "@/lib/sarvam-client";
import { getUser } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!(await getUser())) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.size || file.size > 3_000_000 || !/^(audio|video)\//.test(file.type))
    return Response.json({ error: "Record up to 30 seconds of audio." }, { status: 400 });
  try {
    const res = await sarvamClient().speechToText.transcribe({ file, model: "saaras:v3", mode: "transcribe", language_code: "unknown" });
    return Response.json({ text: res.transcript });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Sarvam could not hear that. Try again." }, { status: 502 });
  }
}
