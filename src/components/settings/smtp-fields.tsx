import { useTranslation } from "@/hooks/use-translation";
import { MAIL_PROVIDER_LABEL_KEYS } from "@/lib/mail-providers";
import type { MonitorSettings } from "@/types/settings";
import { CheckboxField, SecretField, TextField } from "@/components/ui/form-fields";
import { MailHint } from "./mail-hint";

/** Outlook.com has switched off SMTP with a password, so it gets its own notice. */
const OUTLOOK_SMTP_HOST = "smtp-mail.outlook.com";

export interface SmtpFieldsProps {
  settings: MonitorSettings;
  /** The port is required only for the active delivery method. */
  active: boolean;
}

/** Host, port, user, password and TLS mode for sending via an SMTP server. */
export function SmtpFields({ settings, active }: SmtpFieldsProps) {
  const t = useTranslation();
  return (
    <>
      {settings.smtpHost.toLowerCase() === OUTLOOK_SMTP_HOST && (
        <MailHint tone="warn">
          {t("smtp.outlookHint", { provider: t(MAIL_PROVIDER_LABEL_KEYS["microsoft-user"]) })}
        </MailHint>
      )}
      <TextField
        label={t("smtp.host")}
        name="smtpHost"
        defaultValue={settings.smtpHost}
        autoComplete="off"
      />
      <TextField
        label={t("smtp.port")}
        name="smtpPort"
        type="number"
        min={1}
        max={65535}
        required={active}
        defaultValue={settings.smtpPort}
      />
      <TextField
        label={t("smtp.user")}
        name="smtpUser"
        defaultValue={settings.smtpUser}
        autoComplete="off"
      />
      <SecretField
        label={t("smtp.password")}
        name="smtpPassword"
        stored={settings.hasPassword}
        clearName="clearPassword"
        clearLabel={t("smtp.clearPassword")}
      />
      <CheckboxField
        label={t("smtp.secure")}
        name="smtpSecure"
        defaultChecked={settings.smtpSecure}
      />
    </>
  );
}
