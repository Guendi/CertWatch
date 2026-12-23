"use client";

import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/ui/rich-text";

export interface ErrorPageProps {
  /** Renders the segment again, e.g. after the database has been set up. */
  reset: () => void;
}

/** Error boundary for page load errors, such as a database that does not exist yet. */
export default function ErrorPage({ reset }: ErrorPageProps) {
  const t = useTranslation();
  return (
    <main className="mx-auto max-w-382.5 px-10.5 pt-10.75 pb-5.5 laptop:px-6.5 laptop:py-8 mobile:px-4 mobile:pt-6.75 mobile:pb-5">
      <section className="relative mx-auto my-20 w-110 max-w-full rounded-2xl bg-white p-8 shadow-[0_20px_80px_#13241630] mobile:p-6.5">
        <h2 className="mt-5 text-[22px]">{t("errorPage.title")}</h2>
        <p className="text-[12px] leading-[1.8] text-[#849087]">
          <RichText
            text={t("errorPage.text")}
            values={{ command: <code>npm run db:setup</code> }}
          />
        </p>
        <Button onClick={reset}>{t("errorPage.retry")}</Button>
      </section>
    </main>
  );
}
