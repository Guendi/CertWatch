import { useTranslation } from "@/hooks/use-translation";
import { LOCALE_LABELS, LOCALES } from "@/lib/i18n/locales";
import type { MonitorSettings } from "@/types/settings";
import { SelectField, TextField } from "@/components/ui/form-fields";

const WARNING_HINT_ID = "warning-days-hint";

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
      <div>
        <TextField
          label={t("mail.warningDays")}
          name="warningDays"
          type="number"
          min={1}
          max={3650}
          required
          defaultValue={settings.warningDays}
          aria-describedby={WARNING_HINT_ID}
        />
        <p id={WARNING_HINT_ID} className="mt-1.5 mb-0 text-[11px] leading-[1.6] text-muted">
          {t("mail.warningDaysHint")}
        </p>
      </div>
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
