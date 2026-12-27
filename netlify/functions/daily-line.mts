import { sendDailyLines } from "../../lib/daily-push";

export default async function dailyLine() {
  console.log(await sendDailyLines(process.env));
}

// 02:30 UTC is 8 am in India.
export const config = { schedule: "30 2 * * *" };
