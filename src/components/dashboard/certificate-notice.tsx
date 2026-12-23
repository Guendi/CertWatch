import { LockKeyhole } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";

/** Explains the warning threshold directly below the domain list. */
export function CertificateNotice() {
  const t = useTranslation();
  return (
    <div className="mt-6 flex items-center gap-3.75 rounded-[9px] border border-solid border-[#bdd4c3] bg-[#e0ede3] px-5.5 py-5.25 mobile:items-start mobile:p-4">
      <span className="grid size-8.75 shrink-0 place-items-center rounded-lg border border-solid border-[#bdd4c3] bg-[#d1e4d6] text-[#355d46]">
        <LockKeyhole size={19} />
      </span>
      <div>
        <strong className="text-[11px] font-semibold text-[#355d46]">
          {t("dashboard.noticeTitle")}
        </strong>
        <p className="mt-1.25 mb-0 text-[10px] leading-[1.7] text-[#526e5b]">
          {t("dashboard.noticeText")}
        </p>
      </div>
      <span className="ml-auto text-[8px] tracking-[1px] whitespace-nowrap text-[#526e5b] laptop:hidden">
        TLS / SSL
      </span>
    </div>
  );
}
