import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { LanguageSelect } from "@/components/layout/language-select";
import { Panel } from "@/components/ui/panel";

export interface AuthCardProps {
  title: string;
  /** Without text the paragraph is omitted, e.g. when the page only shows a notice. */
  description?: string;
  children: ReactNode;
}

/** Centered card with language selection for pages without sign-in (sign-in, initial setup). */
export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-105">
        <div className="mb-6 flex items-center justify-center font-heading text-[25px] font-extrabold tracking-[-1px]">
          <span className="mr-2.5 grid h-9.25 w-8.25 place-items-center rounded-[11px] bg-brand text-white">
            <ShieldCheck size={23} />
          </span>
          certwatch<span className="text-[#86a18d]">.</span>
        </div>
        <Panel className="p-7">
          <h1 className="mt-0">{title}</h1>
          {description && <p className="text-sm text-muted">{description}</p>}
          {children}
        </Panel>
        <LanguageSelect className="mt-5 px-1" />
      </div>
    </main>
  );
}
