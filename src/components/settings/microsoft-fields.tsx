import { useTranslation } from "@/hooks/use-translation";
import type { MonitorSettings } from "@/types/settings";
import { SecretField, TextField } from "@/components/ui/form-fields";
import { ConsentConnection } from "./consent-connection";
import { MailHint } from "./mail-hint";
import { SecretExpiryNotice } from "./secret-expiry-notice";

export interface MicrosoftFieldsProps {
  settings: MonitorSettings;
  dirty: boolean;
  redirectUri: string;
}

/** App registration in Entra ID, expiry date of the secret and account connection (Graph API). */
export function MicrosoftFields({ settings, dirty, redirectUri }: MicrosoftFieldsProps) {
  const t = useTranslation();
  const configured =
    !!settings.microsoftTenantId && !!settings.microsoftClientId && settings.hasMicrosoftSecret;

  return (
    <>
      <MailHint>{t("microsoft.hint")}</MailHint>
      <TextField
        label={t("microsoft.tenantId")}
        name="microsoftTenantId"
        defaultValue={settings.microsoftTenantId}
        placeholder="consumers / common / GUID"
        autoComplete="off"
      />
      <TextField
        label={t("microsoft.clientId")}
        name="microsoftClientId"
        defaultValue={settings.microsoftClientId}
        autoComplete="off"
      />
      <SecretField
        label={t("microsoft.clientSecret")}
        name="microsoftClientSecret"
        stored={settings.hasMicrosoftSecret}
        clearName="clearMicrosoftSecret"
        clearLabel={t("microsoft.clearSecret")}
      />
      <TextField
        label={t("microsoft.secretExpiresAt")}
        name="microsoftSecretExpiresAt"
        type="date"
        defaultValue={settings.microsoftSecretExpiresAt ?? ""}
      />
      <SecretExpiryNotice expiresAt={settings.microsoftSecretExpiresAt} dirty={dirty} />
      <ConsentConnection
        provider="microsoft-user"
        savedProvider={settings.mailProvider}
        account={settings.microsoftAccount}
        connected={settings.microsoftConnected}
        configured={configured}
        dirty={dirty}
        redirectUri={redirectUri}
        disconnectName="disconnectMicrosoft"
      />
    </>
  );
}
