"use client";

import { Languages } from "lucide-react";
import { useLocaleChange } from "@/hooks/use-locale-change";
import { useTranslation } from "@/hooks/use-translation";
import { LOCALE_LABELS, LOCALES, resolveLocale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/form-fields";

export interface LanguageSelectProps {
  /** Spacing and visibility for each place of use, e.g. only on narrow screens. */
  className?: string;
  /** Shows "Language" to screen readers only, e.g. in the tight top bar. */
  hideLabel?: boolean;
}

/**
 * Language selection; the choice applies to this browser and is stored in a cookie. It is located
 * in the sidebar and, on narrow screens where the sidebar is hidden, in the top bar.
 */
export function LanguageSelect({ className, hideLabel = false }: LanguageSelectProps) {
  const t = useTranslation();
  const { pending, change } = useLocaleChange();

  return (
    <label
      className={cn(
        "flex items-center gap-3 text-[11px] font-medium text-[#7b8580]",
        hideLabel && "gap-2",
        className,
      )}
    >
      <Languages size={18} className="shrink-0" aria-hidden="true" />
      <span className={cn(hideLabel && "sr-only")}>{t("locale.label")}</span>
      <span className="ml-auto w-28">
        <Select
          value={t.locale}
          disabled={pending}
          aria-busy={pending}
          onChange={(event) => change(resolveLocale(event.target.value))}
          className="py-1.5 text-[11px]"
        >
          {LOCALES.map((locale) => (
            <option key={locale} value={locale} lang={locale}>
              {LOCALE_LABELS[locale]}
            </option>
          ))}
        </Select>
      </span>
    </label>
  );
}
