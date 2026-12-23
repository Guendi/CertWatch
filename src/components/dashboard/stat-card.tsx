import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NavigationLink } from "@/components/layout/navigation-link";
import { StatusDot } from "@/components/ui/status-dot";
import { cn } from "@/lib/utils";

/** Color variant of a key figure; matches the certificate statuses of the domain list. */
export type StatTone = "total" | "valid" | "soon" | "expired";

/** Content of a key figure, regardless of whether the card filters or navigates. */
export interface StatCardData {
  title: string;
  /** Numbers are emphasized with two digits, text (e.g. points in time) is shown smaller. */
  value: ReactNode;
  caption: string;
  icon: LucideIcon;
  tone: StatTone;
}

/** Card that triggers a local action on click (e.g. setting a list filter). */
interface ClickableStatCardProps extends StatCardData {
  onClick: () => void;
  href?: never;
}

/** Card that navigates to another page via a link. */
interface LinkedStatCardProps extends StatCardData {
  href: string;
  onClick?: never;
}

/**
 * A card either reacts locally to a click or navigates via a link, never both. As a union of two
 * interfaces, TypeScript enforces exactly one of the two variants.
 */
export type StatCardProps = ClickableStatCardProps | LinkedStatCardProps;

const tones: Record<StatTone, { icon: string; dot: string }> = {
  total: { icon: "bg-[#f2f4f5] text-[#7c8d8f]", dot: "bg-current" },
  valid: { icon: "bg-[#eef6ef] text-[#649575]", dot: "bg-[#7a9c82]" },
  soon: { icon: "bg-[#fcf5e8] text-[#c69a51]", dot: "bg-[#d9b267]" },
  expired: { icon: "bg-[#fbefec] text-[#c97d75]", dot: "bg-[#cf9389]" },
};

const cardClassName =
  "block rounded-[10px] border border-solid border-line bg-white px-5 pt-4.75 pb-4.5 text-left text-inherit no-underline shadow-[0_2px_3px_#223f2202] hover:border-[#b9cabe] hover:shadow-[0_4px_12px_#24412908] wide:p-5.75 laptop:px-3.25 laptop:py-3.75 mobile:p-3.5";

/** Clickable key figure with a reusable layout and a semantic color variant. */
export function StatCard({ href, onClick, ...data }: StatCardProps) {
  // Links use page navigation, which makes React start the view transition.
  return href ? (
    <NavigationLink href={href} className={cardClassName}>
      <StatCardContent {...data} />
    </NavigationLink>
  ) : (
    <button type="button" onClick={onClick} className={cardClassName}>
      <StatCardContent {...data} />
    </button>
  );
}

/** Title with icon, emphasized value and caption with a colored status dot. */
function StatCardContent({ title, value, caption, icon: Icon, tone }: StatCardData) {
  const isNumber = typeof value === "number";
  return (
    <>
      <div className="flex items-center justify-between gap-1.5 text-[11px] font-medium text-[#6e7a72] laptop:text-[10px] compact:text-[12px] mobile:text-[10px]">
        {title}
        <span className={cn("grid size-7.75 place-items-center rounded-lg", tones[tone].icon)}>
          <Icon size={19} />
        </span>
      </div>
      <strong
        className={cn(
          "mt-2.25 mb-3 flex items-center gap-2 font-heading font-[650]",
          isNumber
            ? "text-[32px] tracking-[-1px] mobile:text-[28px]"
            : "text-[18px] tracking-[-0.3px] mobile:text-[16px]",
        )}
      >
        {isNumber ? value.toString().padStart(2, "0") : value}
      </strong>
      <small className="flex items-center gap-1.5 text-[9px] whitespace-nowrap text-[#9ba29d] laptop:text-[8px] compact:text-[10px] mobile:text-[8px]">
        <StatusDot className={cn("size-1.25", tones[tone].dot)} />
        {caption}
      </small>
    </>
  );
}
