import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavigationLink } from "./navigation-link";

export interface NavigationItemProps {
  icon: LucideIcon;
  label: string;
  href: string;
  /** Marks the current page (aria-current). */
  active?: boolean;
  /** Optional number on the right, e.g. the number of domains. */
  count?: number;
}

/** Reusable navigation item with an optional counter. */
export function NavigationItem({ icon: Icon, label, href, active, count }: NavigationItemProps) {
  return (
    <NavigationLink
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "mb-1.5 flex w-full items-center gap-3 rounded-[7px] border-0 bg-transparent px-3.5 py-3.25 text-left text-[12px] font-medium text-[#7b8580] hover:bg-[#f0f4f1] compact:justify-center compact:gap-0 compact:p-3.5 compact:text-[0px]",
        active && "bg-[#eaf1ed] text-[#3f6c52]",
      )}
    >
      <Icon size={18} />
      {label}
      {count !== undefined && (
        <span className="ml-auto rounded-[5px] bg-[#dce8df] px-1.5 py-0.5 text-[10px] compact:hidden">
          {count}
        </span>
      )}
    </NavigationLink>
  );
}
