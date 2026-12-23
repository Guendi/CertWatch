import { useTranslation } from "@/hooks/use-translation";
import { LOCALE_LABELS, LOCALES } from "@/lib/i18n/locales";
import type { MonitorSettings } from "@/types/settings";
import { SelectField, TextField } from "@/components/ui/form-fields";

export interface NotificationFieldsProps {
  settings: MonitorSettings;
}

/** Recipients, warning threshold and language; no influence on which server delivers the emails. */
export function NotificationFields({ settings }: NotificationFieldsProps) {
  const t = useTranslation();
  return (
    <>
      <TextField
        label={t("mail.recipient")}
        name="mailTo"
        type="email"
        defaultValue={settings.mailTo}
      />
      <TextField
        label={t("mail.warningDays")}
        name="warningDays"
        type="number"
        min={1}
        max={3650}
        required
        defaultValue={settings.warningDays}
      />
      {/* The scheduler sends without a browser, so the email language is a setting. */}
      <SelectField label={t("mail.locale")} name="mailLocale" defaultValue={settings.mailLocale}>
        {LOCALES.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {LOCALE_LABELS[locale]}
          </option>
        ))}
      </SelectField>
    </>
  );
}
