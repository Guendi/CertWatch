import { useTranslation } from "@/hooks/use-translation";
import type { Translator } from "@/lib/i18n/translate";
import type { ConsentProvider, MailProvider } from "@/lib/mail-providers";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/form-fields";
import { RichText } from "@/components/ui/rich-text";

export interface ConsentConnectionProps {
  provider: ConsentProvider;
  /** Saved delivery method; the sign-in only starts for the saved one. */
  savedProvider: MailProvider;
  /** Signed-in account (email address) or empty. */
  account: string;
  connected: boolean;
  /** Client ID and secret (for Microsoft also the tenant) are saved. */
  configured: boolean;
  dirty: boolean;
  redirectUri: string;
  /** Name of the checkbox that disconnects the connected account on save. */
  disconnectName: string;
}

/** Connection status, sign-in button and redirect URI for Google or Microsoft with a user. */
export function ConsentConnection({
  provider,
  savedProvider,
  account,
  connected,
  configured,
  dirty,
  redirectUri,
  disconnectName,
}: ConsentConnectionProps) {
  const t = useTranslation();
  // The sign-in reads the saved values; unsaved input would be ignored.
  const ready = savedProvider === provider && configured && !dirty;

  return (
    <div className="col-span-full flex flex-col gap-2 rounded-lg border border-solid border-[#dfe5e0] p-3 text-sm">
      <span>{connectionStatus(connected, account, t)}</span>
      <div>
        <Button
          variant="secondary"
          disabled={!ready}
          onClick={() => window.location.assign(`/api/mail-oauth/start?provider=${provider}`)}
        >
          {t(connected ? "consent.reconnect" : "consent.connect")}
        </Button>
      </div>
      {!ready && <span className="text-[#69756c]">{t("consent.saveFirst")}</span>}
      <span className="text-[#69756c]">
        <RichText
          text={t("consent.redirectUri")}
          values={{ uri: <code className="break-all">{redirectUri}</code> }}
        />
      </span>
      {connected && <CheckboxField label={t("consent.disconnect")} name={disconnectName} />}
    </div>
  );
}

/** Connection status; the account is named only if the provider returned an address. */
function connectionStatus(connected: boolean, account: string, t: Translator) {
  if (!connected) return t("consent.notConnected");
  return account ? t("consent.connectedAs", { account }) : t("consent.connected");
}
