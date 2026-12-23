import { writeLog, failureReason, type AuditContext } from "./audit";
import { inspectCertificate } from "./certificates";
import { isExpiring, reportHtml, reportText } from "./certificate-report";
import { findDomainsByIds, findDomainsToCheck, saveCheckResult } from "./data/domains";
import { loadStoredSettings } from "./data/settings";
import { translatorFor } from "./i18n/translate";
import { sendMail } from "./mail";
import { warnSecretExpiry } from "./secret-expiry";

/** Checks domains in groups of five and sends expiry and secret warnings if necessary. */
export async function checkDomains(id?: string, context: AuditContext = { source: "manual" }) {
  await writeLog({
    ...context,
    event: "check.started",
    message: id ? "Single check started." : "Check of all domains started.",
  });
  try {
    const domains = await findDomainsToCheck(id);
    for (let offset = 0; offset < domains.length; offset += 5) {
      await Promise.all(
        domains.slice(offset, offset + 5).map(async (domain) => {
          const result = await inspectCertificate(domain.hostname);
          await saveCheckResult(domain.id, { ...result, checkSource: context.source });
          await writeLog({
            ...context,
            event: "domain.checked",
            hostname: domain.hostname,
            level: result.error ? "error" : "info",
            message: result.error ?? "Certificate checked successfully.",
          });
        }),
      );
    }
    const settings = await loadStoredSettings();
    await writeLog({
      ...context,
      event: "check.completed",
      message: `${domains.length} domains checked. Individual check errors are listed in the domain entries.`,
    });
    if (!settings?.mailTo) return;
    const checked = await findDomainsByIds(domains.map((d) => d.id));
    const expiring = checked.filter((d) => isExpiring(d.validUntil, settings.warningDays));
    if (expiring.length) {
      const t = translatorFor(settings.mailLocale);
      await sendMail(
        settings,
        t("warningMail.subject", { hostnames: expiring.map((d) => d.hostname).join(", ") }),
        reportText(expiring, { t }),
        reportHtml(expiring, {
          warningDays: settings.warningDays,
          title: t(
            context.source === "scheduler" ? "warningMail.schedulerTitle" : "warningMail.title",
          ),
          t,
        }),
      );
      await writeLog({
        ...context,
        event: "mail.warning.sent",
        message: "Certificate warning accepted by the mail provider.",
      });
    }
    await warnSecretExpiry(settings, context);
  } catch (error) {
    await writeLog({
      ...context,
      level: "error",
      event: "check.failed",
      message: failureReason(error),
    });
    throw error;
  }
}
