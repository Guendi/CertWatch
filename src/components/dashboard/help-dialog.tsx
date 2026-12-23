import { Check, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

const TITLE_ID = "help-title";

export interface HelpDialogProps {
  onClose: () => void;
}

/** Short explanation of storage, status colors and manual checks. */
export function HelpDialog({ onClose }: HelpDialogProps) {
  const t = useTranslation();
  return (
    <Modal titleId={TITLE_ID} onClose={onClose}>
      <ShieldCheck size={32} className="text-[#48765d]" />
      <h2 id={TITLE_ID} className="mt-5 text-[22px]">
        {t("help.title")}
      </h2>
      <div className="text-[12px] leading-[1.8] text-[#849087]">
        <p>{t("help.storage")}</p>
        <p>{t("help.colors")}</p>
        <p>{t("help.scheduler")}</p>
      </div>
      <Button onClick={onClose}>
        <Check size={17} /> {t("help.confirm")}
      </Button>
    </Modal>
  );
}
