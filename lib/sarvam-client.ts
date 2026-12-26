import "server-only";
import { SarvamAIClient } from "sarvamai";

export function sarvamClient() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY;
  if (!apiSubscriptionKey) throw new Error("SARVAM_API_KEY is missing.");
  return new SarvamAIClient({ apiSubscriptionKey });
}
