import "dotenv/config";
import { writeLog, failureReason } from "../src/lib/audit";
import { runScheduledCheck } from "../src/lib/scheduler";
import { db } from "../src/lib/db";
import { clearSchedulerHeartbeat, publishSchedulerHeartbeat } from "../src/lib/data/settings";
import { pruneLogs } from "../src/lib/log-retention";
import { HEARTBEAT_INTERVAL_MS } from "../src/lib/worker-heartbeat";

/** Interval at which the worker checks the stored schedule for due runs. */
const POLL_INTERVAL_MS = 10_000;
/** Interval at which expired logs are deleted according to the retention period. */
const CLEANUP_INTERVAL_MS = 3_600_000;

let stopping = false;
process.on("SIGINT", () => {
  stopping = true;
});
process.on("SIGTERM", () => {
  stopping = true;
});
console.log("CertWatch scheduler started (polling every 10 seconds).");
// --once: exactly one pass, e.g. for an external cron job.
const once = process.argv.includes("--once");
let heartbeat: ReturnType<typeof setInterval> | undefined;
let lastCleanup = 0;

/** Waits for the next pass but reacts to a stop signal every second. */
async function waitForNextPoll() {
  for (let elapsed = 0; elapsed < POLL_INTERVAL_MS && !stopping; elapsed += 1000)
    await new Promise((resolve) => setTimeout(resolve, 1000));
}

try {
  await publishSchedulerHeartbeat();
  await writeLog({
    source: "scheduler",
    event: "scheduler.started",
    message: "Scheduler started.",
  });
  // Report that the worker is still running, independently of long certificate checks.
  heartbeat = setInterval(() => {
    void publishSchedulerHeartbeat().catch(async (error) => {
      await writeLog({
        source: "scheduler",
        level: "error",
        event: "scheduler.heartbeat.failed",
        message: failureReason(error),
      });
    });
  }, HEARTBEAT_INTERVAL_MS);
  do {
    try {
      if (Date.now() - lastCleanup >= CLEANUP_INTERVAL_MS) {
        await pruneLogs();
        lastCleanup = Date.now();
      }
      if (await runScheduledCheck())
        console.log(`${new Date().toISOString()}: Scheduled check completed.`);
    } catch (error) {
      await writeLog({
        source: "scheduler",
        level: "error",
        event: "scheduler.failed",
        message: failureReason(error),
      });
      if (once) process.exitCode = 1;
    }
    if (once) break;
    await waitForNextPoll();
  } while (!stopping);
} catch (error) {
  await writeLog({
    source: "scheduler",
    level: "error",
    event: "scheduler.start.failed",
    message: failureReason(error),
  });
  process.exitCode = 1;
} finally {
  await writeLog({
    source: "scheduler",
    event: "scheduler.stopped",
    message: once ? "Single worker run finished." : "Scheduler is stopping (stop signal).",
  });
  if (heartbeat) clearInterval(heartbeat);
  // A worker that exits cleanly signs off so that the interface shows "unreachable" immediately.
  if (!once) await clearSchedulerHeartbeat().catch(() => {});
  await db.$disconnect();
}
