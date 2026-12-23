import type { Instrumentation } from "next";

/** Also captures unhandled server, render and server action errors. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { writeLog, failureReason } = await import("./lib/audit");
    await writeLog({
      source: "system",
      level: "error",
      event: "server.failed",
      message: `${context.routeType} ${context.routePath}: ${failureReason(error)}`,
    });
  }
};
