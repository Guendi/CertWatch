import { authorizeRequest } from "@/lib/auth";
import { getTranslator } from "@/lib/i18n/server";
import { getLogPage } from "@/lib/log-query";

export const runtime = "nodejs";

/** Serves a log page as JSON for paging and filtering without a page reload. */
export async function GET(request: Request) {
  const access = await authorizeRequest("logs.read");
  if (access instanceof Response) return access;
  try {
    return Response.json(await getLogPage(Object.fromEntries(new URL(request.url).searchParams)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: (await getTranslator())("logs.loadFailed") }, { status: 500 });
  }
}
