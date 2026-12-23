import { failureReason, writeLog } from "@/lib/audit";
import { authorizeRequest } from "@/lib/auth";
import { createBackup } from "@/lib/backup";
import { getTranslator } from "@/lib/i18n/server";
import { requestContext } from "@/lib/request-context";

export const runtime = "nodejs";

/** Serves the current backup as an uncached JSON file for download. */
export async function GET() {
  const access = await authorizeRequest("system.manage");
  if (access instanceof Response) return access;
  const context = await requestContext();
  try {
    const backup = await createBackup();
    const date = backup.exportedAt.slice(0, 10);
    await writeLog({
      ...context,
      event: "backup.exported",
      message: `Backup with ${backup.domains.length} domains exported.`,
    });
    return new Response(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="certwatch-backup-${date}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "backup.export.failed",
      message: failureReason(error),
    });
    const t = await getTranslator();
    return Response.json(
      { error: t("backup.exportFailed", { reason: failureReason(error, t) }) },
      { status: 500 },
    );
  }
}
