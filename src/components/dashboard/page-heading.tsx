import { Plus } from "lucide-react";
import { useCan } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";

export interface PageHeadingProps {
  onAddDomain: () => void;
}

/** Dashboard title and the primary way to add a domain. */
export function PageHeading({ onAddDomain }: PageHeadingProps) {
  const t = useTranslation();
  const can = useCan();
  return (
    <div className="mb-7.75 flex items-center justify-between gap-5 wide:mb-10 compact:items-start mobile:flex-col">
      <div>
        <div className="mb-2.5 text-[9px] font-semibold tracking-[1.9px] text-[#829287] compact:text-[8px]">
          {t("dashboard.eyebrow")}
        </div>
        <h1 className="compact:text-[27px] mobile:text-[29px]">
          {t("dashboard.title")}
          <span className="text-[#779e7f]">.</span>
        </h1>
        <p className="mt-2.5 mb-0 text-[12px] text-[#8a938e]">{t("dashboard.subtitle")}</p>
      </div>
      {can("domains.manage") && (
        <Button
          onClick={onAddDomain}
          className="compact:p-2.5 compact:text-[10px] mobile:w-full mobile:p-3.25"
        >
          <Plus size={18} /> {t("dashboard.addDomain")}
        </Button>
      )}
    </div>
  );
}
