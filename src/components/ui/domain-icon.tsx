import { Globe2, Plus } from "lucide-react";

export interface DomainIconProps {
  /** Adds a small plus sign, e.g. in the "Add first domain" empty state. */
  showPlus?: boolean;
  size?: number;
}

/** Large domain icon for empty states and dialogs, optionally with a plus sign. */
export function DomainIcon({ showPlus = false, size = 30 }: DomainIconProps) {
  return (
    <span className="relative inline-flex size-16.25 items-center justify-center rounded-[18px] border border-solid border-[#e4ece1] bg-[#f0f5ef] text-[#6f9175]">
      <Globe2 size={size} />
      {showPlus && (
        <span className="absolute -right-1 -bottom-1 grid size-5.75 place-items-center rounded-full border-[3px] border-solid border-white bg-[#60896a] text-white">
          <Plus size={12} />
        </span>
      )}
    </span>
  );
}
