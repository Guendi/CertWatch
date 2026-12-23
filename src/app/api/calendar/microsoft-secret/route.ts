import type { NextRequest } from "next/server";
import { authorizeRequest } from "@/lib/auth";
import { secretReminderIcs } from "@/lib/calendar";
import { loadStoredSettings } from "@/lib/data/settings";
import { getTranslator } from "@/lib/i18n/server";
import { appOrigin } from "@/lib/mail-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Serves the reminder for the Microsoft client secret expiry as an .ics file. */
export async function GET(request: NextRequest) {
  const access = await authorizeRequest("mail.configure");
  if (access instanceof Response) return access;
  const [settings, t] = await Promise.all([loadStoredSettings(), getTranslator()]);
  if (!settings?.microsoftSecretExpiresAt)
    return Response.json({ error: t("secretExpiry.missing") }, { status: 404 });
  const ics = secretReminderIcs({
    expiresAt: settings.microsoftSecretExpiresAt,
    clientId: settings.microsoftClientId,
    settingsUrl: new URL("/mail", appOrigin(request.headers)).toString(),
    // The entry is downloaded in the browser and therefore follows the interface language.
    t,
  });
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="certwatch-microsoft-secret.ics"',
      "Cache-Control": "no-store",
    },
  });
}
