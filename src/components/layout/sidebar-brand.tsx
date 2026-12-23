import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { NavigationLink as Link } from "./navigation-link";

/** Logo above the navigation. */
export function SidebarBrand() {
  const t = useTranslation();
  return (
    <Link
      href="/"
      aria-label={t("layout.homeLink")}
      className="flex items-center px-2.5 font-heading text-[25px] font-extrabold tracking-[-1px] compact:justify-center compact:p-0 compact:text-[0px]"
    >
      <span className="mr-2.5 grid h-9.25 w-8.25 place-items-center rounded-[11px] bg-brand text-white compact:m-0">
        <ShieldCheck size={23} />
      </span>
      certwatch<span className="text-[#86a18d]">.</span>
    </Link>
  );
}
