"use client";

import type { FocusEvent, FormEvent } from "react";
import { emailReport, saveSettings } from "@/app/settings-actions";
import { useCan } from "@/hooks/use-current-user";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useSettingsActions } from "@/hooks/use-settings-actions";
import { useTranslation } from "@/hooks/use-translation";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { settingsFormCheck } from "@/lib/schemas/settings";
import type { MonitorSettings, SettingsSection } from "@/types/settings";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button } from "@/components/ui/button";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { Panel } from "@/components/ui/panel";
import { MailFields, type MailOAuthView } from "./mail-fields";
import { MailHint } from "./mail-hint";
import { NotificationFields } from "./notification-fields";
import { ReportButton } from "./report-button";
import { ScheduleFields } from "./schedule-fields";
import { SchedulerStatus } from "./scheduler-status";

const SECTION_TITLES: Record<SettingsSection, MessageKey> = {
  mail: "settings.mailTitle",
  scheduler: "settings.schedulerTitle",
};

export interface SettingsPanelProps {
  settings: MonitorSettings;
  /** Section saved by this form; fields of other sections stay untouched. */
  section: SettingsSection;
  /** Mail section only: redirect URI and result of the last sign-in. */
  mailOAuth?: MailOAuthView;
}

/** Connects the separate settings forms with saving, sending and status feedback. */
export function SettingsPanel({ settings, section, mailOAuth }: SettingsPanelProps) {
  const actions = useSettingsActions();
  const fields = useFieldErrors();
  const t = useTranslation();
  const isMail = section === "mail";
  const can = useCan();
  const canEdit = can(isMail ? "mail.configure" : "scheduler.edit");
  const canEditMailServer = can("mail.server");

  /** Validates the form with the same schema that the server enforces. */
  function check(form: HTMLFormElement, focus: boolean) {
    const { schema, input } = settingsFormCheck(
      section,
      new FormData(form),
      {
        googleClientSecret: settings.hasGoogleSecret,
        microsoftClientSecret: settings.hasMicrosoftSecret,
      },
      canEditMailServer,
    );
    return fields.validate(schema, input, focus) !== null;
  }

  /** Saves exactly the section of this form, provided that validation in the browser succeeds. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!check(event.currentTarget, true)) {
      actions.reject(t("validation.checkFields"));
      return;
    }
    const form = new FormData(event.currentTarget);
    actions.run(() => saveSettings(section, form), "save", fields.showServerError);
  }

  /** After an error, messages that have been resolved disappear as soon as the field is left. */
  function recheck(event: FocusEvent<HTMLFormElement>) {
    if (fields.hasErrors) check(event.currentTarget, false);
  }

  return (
    <Panel className="my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base">{t(SECTION_TITLES[section])}</h2>
        {isMail && (
          <ReportButton
            sending={actions.busyAction === "send"}
            // The report uses saved settings; unsaved ones would be ignored.
            disabled={actions.pending || actions.dirty}
            onClick={() => actions.run(emailReport, "send")}
          />
        )}
      </div>
      <ActionFeedback
        message={actions.message}
        pending={actions.busyAction !== null}
        failed={actions.failed}
      />
      {isMail && <ReportHint dirty={actions.dirty} />}
      {/* noValidate: the messages come from the schema, not from the browser language. */}
      <form
        ref={fields.formRef}
        noValidate
        onChange={() => actions.setDirty(true)}
        onBlur={recheck}
        onSubmit={handleSubmit}
      >
        <fieldset
          disabled={actions.pending || !canEdit}
          className="m-0 grid grid-cols-2 gap-4 border-0 p-0 pt-4 mobile:grid-cols-1"
        >
          <FieldErrorsProvider errors={fields.errors}>
            {!isMail && <ScheduleFields settings={settings} />}
            {isMail && canEditMailServer && (
              <MailFields settings={settings} oauth={mailOAuth} dirty={actions.dirty} />
            )}
            {isMail && !canEditMailServer && (
              <>
                <MailHint>{t("mail.serverAdminOnly")}</MailHint>
                <NotificationFields settings={settings} />
              </>
            )}
          </FieldErrorsProvider>
          {canEdit && (
            <div>
              <Button type="submit" disabled={actions.pending}>
                {t(actions.busyAction === "save" ? "common.saving" : "settings.submit")}
              </Button>
            </div>
          )}
        </fieldset>
      </form>
      {section === "scheduler" && <SchedulerStatus settings={settings} />}
    </Panel>
  );
}

interface ReportHintProps {
  dirty: boolean;
}

/** Explains the content of the report and why it does not use unsaved changes. */
function ReportHint({ dirty }: ReportHintProps) {
  const t = useTranslation();
  return (
    <p className="text-sm text-[#69756c]">
      {t("report.hint")} {t(dirty ? "report.hintDirty" : "report.hintSaved")}
    </p>
  );
}
