import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails } from "web-push";

type Row = { endpoint: string; p256dh: string; auth: string; body: string; title: string };

// Sends each subscribed browser one of its reader's lines. Run by netlify/functions/daily-line.mts.
export async function sendDailyLines(env: Record<string, string | undefined>) {
  const need = (name: string) => {
    if (!env[name]) throw new Error(`${name} is not set.`);
    return env[name];
  };
  const supabase = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), { auth: { persistSession: false } });
  const secret = need("PUSH_SECRET");
  setVapidDetails("https://kitaab-club.netlify.app", need("NEXT_PUBLIC_VAPID_PUBLIC_KEY"), need("VAPID_PRIVATE_KEY"));

  const { data, error } = await supabase.rpc("daily_push", { secret });
  if (error) throw new Error(error.message);
  const count = { sent: 0, removed: 0, failed: 0 };
  await Promise.all((data as Row[]).map(async (row) => {
    const short = row.body.length > 160 ? `${row.body.slice(0, 157)}…` : row.body;
    try {
      await sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify({ title: row.title, body: short }),
        { TTL: 43_200, timeout: 10_000 },
      );
      count.sent++;
    } catch (e) {
      // 404 and 410: the browser dropped the subscription.
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await supabase.rpc("drop_push", { secret, gone: row.endpoint });
        count.removed++;
      } else count.failed++;
    }
  }));
  return count;
}
