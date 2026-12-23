import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SearchFieldProps {
  /** Accessible name; the placeholder does not replace it. */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Optional addition at the end of the field, e.g. an icon. */
  children?: ReactNode;
}

/** Controlled search field with an icon for filtering a list. */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  className,
  children,
}: SearchFieldProps) {
  return (
    <div
      className={cn(
        "flex max-w-55 items-center gap-1.75 rounded-md border border-solid border-[#e6eae6] px-2.5 py-2 text-[#a0a9a1] focus-within:outline-2 focus-within:outline-[#adc4b2]",
        className,
      )}
    >
      <Search size={16} className="shrink-0" />
      <input
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 border-0 bg-transparent text-[10px] text-ink outline-none placeholder:text-[#a0a9a1]"
      />
      {children}
    </div>
  );
}
