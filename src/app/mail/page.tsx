import { headers } from "next/headers";
import { requirePagePermission } from "@/lib/auth";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { getSettings } from "@/lib/settings";
import { countDomains } from "@/lib/data/domains";
import { getTranslator } from "@/lib/i18n/server";
import { oauthRedirectUri } from "@/lib/mail-oauth";
import { oauthNotice } from "@/lib/mail-oauth-flow";
import type { SearchParamsPageProps } from "@/types/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Loads safe mail settings and renders the standalone mail page. */
export default async function MailPage({ searchParams }: SearchParamsPageProps) {
  await requirePagePermission("mail.configure");
  const [settings, domainCount, { oauth }, requestHeaders, t] = await Promise.all([
    getSettings(),
    countDomains(),
    searchParams,
    headers(),
    getTranslator(),
  ]);
  const notice = oauthNotice(oauth, t);
  return (
    <SettingsScreen page="mail" domainCount={domainCount}>
      <SettingsPanel
        section="mail"
        settings={settings}
        mailOAuth={{ redirectUri: oauthRedirectUri(requestHeaders), notice }}
      />
    </SettingsScreen>
  );
}
