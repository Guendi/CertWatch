"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteGroup } from "@/app/group-actions";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { useTranslation } from "@/hooks/use-translation";
import type { Translator } from "@/lib/i18n/translate";
import { deleteGroupSchema } from "@/lib/schemas/group";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldErrorsProvider } from "@/components/ui/field-error";
import { SelectField } from "@/components/ui/form-fields";
import { RichText } from "@/components/ui/rich-text";
import { GroupNameField } from "./group-name-field";

/** Option value for keeping the domains without a group. */
const NO_GROUP = "";
/** Option value for moving to a new group; the null character cannot clash with any group name. */
const NEW_GROUP = "\u0000new";

export interface DeleteGroupDialogProps {
  group: string;
  domainCount: number;
  /** All existing groups; the one being deleted is hidden as a target. */
  groups: string[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Deletes a group and lets the user choose what happens to its domains. */
export function DeleteGroupDialog({
  group,
  domainCount,
  groups,
  onClose,
  onSuccess,
}: DeleteGroupDialogProps) {
  const [target, setTarget] = useState(NO_GROUP);
  const [newGroup, setNewGroup] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const fields = useFieldErrors();
  const t = useTranslation();
  const creating = target === NEW_GROUP;
  const hasDomains = domainCount > 0;

  /** Deletes the group and moves its domains to the selected target. */
  function confirmDelete() {
    setError("");
    const data = fields.validate(deleteGroupSchema(creating), {
      target: creating ? newGroup : target,
    });
    if (!data) return;
    startTransition(async () => {
      const result = await deleteGroup(group, data.target);
      if (result.error) {
        // Without an input field (existing target group), a field error is shown in general.
        if (!(creating && fields.showServerError(result))) setError(result.error);
        return;
      }
      onSuccess(result.success ?? "");
      onClose();
    });
  }

  return (
    <ConfirmDialog
      titleId="delete-group-title"
      title={t("deleteGroup.title")}
      icon={Trash2}
      description={
        <RichText
          text={t("deleteGroup.description", { assigned: describeAssignedDomains(domainCount, t) })}
          values={{ name: <strong className="break-all text-ink">{group}</strong> }}
        />
      }
      confirmLabel={t("deleteGroup.confirm")}
      pendingLabel={t("common.deleting")}
      pending={pending}
      error={error}
      // With assigned domains, the target selection receives the focus, otherwise "Cancel".
      autoFocusCancel={!hasDomains}
      onClose={onClose}
      onConfirm={confirmDelete}
    >
      {hasDomains && (
        <div className="mt-5 space-y-3">
          <TargetGroupSelect
            value={target}
            groups={groups.filter((name) => name !== group)}
            disabled={pending}
            onChange={setTarget}
          />
          {creating && (
            <FieldErrorsProvider errors={fields.errors}>
              <GroupNameField
                name="target"
                value={newGroup}
                disabled={pending}
                onChange={setNewGroup}
              />
            </FieldErrorsProvider>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}

interface TargetGroupSelectProps {
  value: string;
  /** Possible target groups without the group being deleted. */
  groups: string[];
  disabled: boolean;
  onChange: (value: string) => void;
}

/** Selection of what happens to the domains of the deleted group. */
function TargetGroupSelect({ value, groups, disabled, onChange }: TargetGroupSelectProps) {
  const t = useTranslation();
  return (
    <SelectField
      data-autofocus
      label={t("deleteGroup.target")}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value={NO_GROUP}>{t("deleteGroup.keep")}</option>
      {groups.map((name) => (
        <option key={name} value={name}>
          {t("deleteGroup.moveTo", { name })}
        </option>
      ))}
      <option value={NEW_GROUP}>{t("deleteGroup.moveToNew")}</option>
    </SelectField>
  );
}

/** Describes how many domains are affected; the domains themselves are never deleted. */
function describeAssignedDomains(count: number, t: Translator) {
  return count === 0 ? t("deleteGroup.noDomains") : t("deleteGroup.assigned", { count });
}
