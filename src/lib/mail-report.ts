import { reportHtml, reportText } from "./certificate-report";
import { listDomainsByHostname } from "./data/domains";
import { loadStoredSettings } from "./data/settings";
import { AppError } from "./i18n/app-error";
import { translatorFor } from "./i18n/translate";
import { sendMail } from "./mail";

/** Sends all stored results and returns the confirmed recipient. */
export async function sendReport() {
  const settings = await loadStoredSettings();
  if (!settings) throw new AppError("report.settingsMissing");
  const domains = await listDomainsByHostname();
  const t = translatorFor(settings.mailLocale);
  await sendMail(
    settings,
    t("reportMail.subject"),
    reportText(domains, { t }),
    reportHtml(domains, { warningDays: settings.warningDays, t }),
  );
  return settings.mailTo;
}
