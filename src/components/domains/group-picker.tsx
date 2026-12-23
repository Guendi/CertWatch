import { Plus } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/form-fields";
import { GroupNameField } from "@/components/groups/group-name-field";

export interface GroupPickerProps {
  groups: string[];
  /** Selected existing group; empty means "No group". */
  selected: string;
  /** A new name is entered instead of choosing an existing group. */
  creating: boolean;
  newGroupName: string;
  disabled: boolean;
  autoFocus?: boolean;
  onSelect: (group: string) => void;
  onToggleCreating: () => void;
  onNewGroupNameChange: (name: string) => void;
}

/** Selection of an existing group or input of a new one, toggled with the plus button. */
export function GroupPicker({
  groups,
  selected,
  creating,
  newGroupName,
  disabled,
  autoFocus,
  onSelect,
  onToggleCreating,
  onNewGroupNameChange,
}: GroupPickerProps) {
  const t = useTranslation();
  return (
    <div className="mb-5 space-y-3">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <SelectField
            data-autofocus={autoFocus ? true : undefined}
            label={t("domainForm.group")}
            value={selected}
            disabled={disabled || creating}
            onChange={(event) => onSelect(event.target.value)}
          >
            <option value="">{t("domains.noGroup")}</option>
            {groups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </SelectField>
        </div>
        <Button
          variant="secondary"
          aria-label={t(creating ? "domainForm.cancelNewGroup" : "domainForm.newGroup")}
          aria-expanded={creating}
          disabled={disabled}
          onClick={onToggleCreating}
        >
          {creating ? t("common.cancel") : <Plus size={17} />}
        </Button>
      </div>
      {creating && (
        <GroupNameField
          name="groupName"
          value={newGroupName}
          disabled={disabled}
          onChange={onNewGroupNameChange}
        />
      )}
    </div>
  );
}
