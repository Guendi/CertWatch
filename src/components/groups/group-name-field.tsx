import { useTranslation } from "@/hooks/use-translation";
import { GROUP_NAME_MAX_LENGTH } from "@/lib/group-name";
import { TextField, type TextFieldProps } from "@/components/ui/form-fields";

export interface GroupNameFieldProps extends Omit<TextFieldProps, "label" | "onChange"> {
  /** Default: "New group" in the selected language. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

/** Required field for a group name with a consistent maximum length and sample text. */
export function GroupNameField({ label, onChange, ...props }: GroupNameFieldProps) {
  const t = useTranslation();
  return (
    <TextField
      label={label ?? t("groups.new")}
      placeholder={t("groups.namePlaceholder")}
      required
      maxLength={GROUP_NAME_MAX_LENGTH}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}
