import { writeLog, failureReason, type AuditContext } from "./audit";
import { inspectCertificate } from "./certificates";
import { isExpiring, reportHtml, reportText, type ReportDomain } from "./certificate-report";
import { findDomainsByIds, findDomainsToCheck, saveCheckResult } from "./data/domains";
import { loadStoredSettings } from "./data/settings";
import { translatorFor } from "./i18n/translate";
import { sendMail } from "./mail";
import { warnSecretExpiry } from "./secret-expiry";

/** Checks one or all domains in groups of five and returns them with the new results. */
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
    await writeLog({
      ...context,
      event: "check.completed",
      message: `${domains.length} domains checked. Individual check errors are listed in the domain entries.`,
    });
    return await findDomainsByIds(domains.map((domain) => domain.id));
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

/**
 * Sends the expiry and secret warnings. Only the scheduler calls this: whoever starts a check in the
 * interface sees the result there and needs no email.
 */
export async function sendWarnings(domains: ReportDomain[], context: AuditContext) {
  const settings = await loadStoredSettings();
  if (!settings?.mailTo) return;
  const expiring = domains.filter((domain) => isExpiring(domain.validUntil, settings.warningDays));
  if (expiring.length) {
    const t = translatorFor(settings.mailLocale);
    await sendMail(
      settings,
      t("warningMail.subject", { hostnames: expiring.map((d) => d.hostname).join(", ") }),
      reportText(expiring, { t }),
      reportHtml(expiring, {
        warningDays: settings.warningDays,
        title: t("warningMail.schedulerTitle"),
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
}
