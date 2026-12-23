"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/use-translation";
import { MAIL_PROVIDER_LABEL_KEYS, MAIL_PROVIDERS, type MailProvider } from "@/lib/mail-providers";
import type { MonitorSettings } from "@/types/settings";
import { SelectField, TextField } from "@/components/ui/form-fields";
import { GoogleFields } from "./google-fields";
import { MailHint } from "./mail-hint";
import { MicrosoftFields } from "./microsoft-fields";
import { NotificationFields } from "./notification-fields";
import { ProviderGroup } from "./provider-group";
import { SmtpFields } from "./smtp-fields";

/** Details about the OAuth sign-in, determined on the server. */
export interface MailOAuthView {
  redirectUri: string;
  /** Result of the last sign-in (from `?oauth=`), otherwise null. */
  notice: { message: string; failed: boolean } | null;
}

export interface MailFieldsProps {
  settings: MonitorSettings;
  oauth?: MailOAuthView;
  dirty: boolean;
}

/**
 * Delivery method, credentials, recipients and warning threshold; empty secrets keep the stored
 * value.
 */
export function MailFields({ settings, oauth, dirty }: MailFieldsProps) {
  const [provider, setProvider] = useState<MailProvider>(settings.mailProvider);
  const redirectUri = oauth?.redirectUri ?? "";
  const t = useTranslation();

  return (
    <>
      {oauth?.notice && (
        <MailHint
          tone={oauth.notice.failed ? "warn" : "success"}
          role={oauth.notice.failed ? "alert" : "status"}
        >
          {oauth.notice.message}
        </MailHint>
      )}
      <div className="col-span-full">
        <SelectField
          label={t("mail.provider")}
          name="mailProvider"
          value={provider}
          onChange={(event) => setProvider(event.target.value as MailProvider)}
        >
          {MAIL_PROVIDERS.map((value) => (
            <option key={value} value={value}>
              {t(MAIL_PROVIDER_LABEL_KEYS[value])}
            </option>
          ))}
        </SelectField>
      </div>

      <ProviderGroup show={provider === "smtp"}>
        <SmtpFields settings={settings} active={provider === "smtp"} />
      </ProviderGroup>
      <ProviderGroup show={provider === "google"}>
        <GoogleFields settings={settings} dirty={dirty} redirectUri={redirectUri} />
      </ProviderGroup>
      <ProviderGroup show={provider === "microsoft-user"}>
        <MicrosoftFields settings={settings} dirty={dirty} redirectUri={redirectUri} />
      </ProviderGroup>

      <TextField
        // With OAuth the sender may stay empty; the connected account then sends the email.
        label={t(provider === "smtp" ? "mail.sender" : "mail.senderOptional")}
        name="mailFrom"
        type="email"
        defaultValue={settings.mailFrom}
      />
      <NotificationFields settings={settings} />
    </>
  );
}
