import { useTranslation } from "@/hooks/use-translation";
import type { MonitorSettings } from "@/types/settings";
import { SecretField, TextField } from "@/components/ui/form-fields";
import { ConsentConnection } from "./consent-connection";
import { MailHint } from "./mail-hint";

export interface GoogleFieldsProps {
  settings: MonitorSettings;
  dirty: boolean;
  redirectUri: string;
}

/** OAuth client from the Google Cloud Console and connection of the sender account (Gmail API). */
export function GoogleFields({ settings, dirty, redirectUri }: GoogleFieldsProps) {
  const t = useTranslation();
  return (
    <>
      <MailHint>{t("google.hint")}</MailHint>
      <TextField
        label={t("google.clientId")}
        name="googleClientId"
        defaultValue={settings.googleClientId}
        autoComplete="off"
      />
      <SecretField
        label={t("google.clientSecret")}
        name="googleClientSecret"
        stored={settings.hasGoogleSecret}
        clearName="clearGoogleSecret"
        clearLabel={t("google.clearSecret")}
      />
      <ConsentConnection
        provider="google"
        savedProvider={settings.mailProvider}
        account={settings.googleAccount}
        connected={settings.googleConnected}
        configured={!!settings.googleClientId && settings.hasGoogleSecret}
        dirty={dirty}
        redirectUri={redirectUri}
        disconnectName="disconnectGoogle"
      />
    </>
  );
}
