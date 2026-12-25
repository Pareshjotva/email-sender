import "dotenv/config";
import { setTimeout as delay } from "node:timers/promises";
import { connectDB } from "../lib/db";
import { processNextCampaign } from "../lib/queue/emailQueue";

async function run() {
  if (!["preview", "live"].includes(process.env.MAIL_MODE ?? "")) throw new Error("Invalid MAIL_MODE");
  console.log("Campaign worker starting", process.env.MAIL_MODE);
  while (true) {
    try {
      await connectDB();
      if (!await processNextCampaign()) await delay(2000);
    } catch (error) {
      console.error(error);
      await delay(5000);
    }
  }
}

void run();
