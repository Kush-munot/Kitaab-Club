import { createClient } from "./supabase/client";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export const pushSupported = () => !!KEY && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function current() {
  const registration = await navigator.serviceWorker?.getRegistration("/");
  return (await registration?.pushManager?.getSubscription()) ?? null;
}

// On only if this browser is subscribed and the signed-in reader's row for it exists.
export async function pushIsOn() {
  const subscription = await current();
  if (!subscription) return false;
  const { data } = await createClient().from("push_subscriptions").select("endpoint").eq("endpoint", subscription.endpoint).maybeSingle();
  return !!data;
}

export async function stopPush() {
  const subscription = await current();
  if (!subscription) return;
  const { error } = await createClient().from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  // Unsubscribed even if the row stays: the sender removes it when the push service refuses it.
  await subscription.unsubscribe();
  if (error) throw error;
}

export async function startPush() {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked for this site. Allow them in your browser settings.");
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  // A fresh subscription, never one left by an earlier reader of this browser.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY });
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await createClient().from("push_subscriptions").insert({ endpoint, p256dh: keys!.p256dh, auth: keys!.auth });
  if (error) {
    await subscription.unsubscribe();
    throw new Error("Could not turn it on. Try again.");
  }
}
