import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import packageJson from "../../../package.json";

/** Unobtrusive page footer that wraps on small screens. */
export function Footer() {
  const t = useTranslation();
  return (
    <footer className="flex justify-between pt-6.5 text-[11px] text-[#a8afa7] mobile:gap-3.75 mobile:text-[10px]">
      <span className="mobile:max-w-32.5 mobile:leading-[1.7]">{t("layout.footer")}</span>
      <span className="flex items-center gap-1.75">
        <ShieldCheck size={14} /> CertWatch <span className="mx-0.75">·</span> v
        {packageJson.version}
      </span>
    </footer>
  );
}
