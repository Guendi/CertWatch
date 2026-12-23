import { useTranslation } from "@/hooks/use-translation";
import { FieldError, useFieldError } from "@/components/ui/field-error";

const INPUT_ID = "hostname";
const HINT_ID = "hostname-hint";

export interface HostnameFieldProps {
  value: string;
  /** Explanation below the field, linked to the field via aria-describedby. */
  hint: string;
  autoFocus: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

/**
 * Domain name input; also accepts full URLs, which the server normalizes. An error for the
 * "hostname" field appears between the field and the explanation.
 */
export function HostnameField({ value, hint, autoFocus, disabled, onChange }: HostnameFieldProps) {
  const t = useTranslation();
  const field = useFieldError(INPUT_ID, undefined, HINT_ID);
  return (
    <>
      <label htmlFor={INPUT_ID} className="mb-2.25 block text-[12px] font-semibold">
        {t("domainForm.hostname")}
      </label>
      <input
        id={INPUT_ID}
        name={INPUT_ID}
        data-autofocus={autoFocus ? true : undefined}
        required
        autoComplete="off"
        placeholder={t("domainForm.hostnamePlaceholder")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-describedby={HINT_ID}
        {...field.inputProps}
        className="w-full rounded-[7px] border border-solid border-[#d9e3d8] p-3 text-[#344c3c] outline-[#8daa95]"
      />
      <div className="mt-2.25 mb-5.5 flex flex-col gap-1">
        <FieldError id={field.errorId} message={field.message} />
        <small id={HINT_ID} className="block text-[10px] text-[#98a193]">
          {hint}
        </small>
      </div>
    </>
  );
}
