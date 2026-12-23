import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getTranslator } from "@/lib/i18n/server";

/** Shows a friendly error page for routes that do not exist. */
export default async function NotFound() {
  const t = await getTranslator();
  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-6 py-12 text-center text-ink">
      <section className="flex max-w-md flex-col items-center">
        <div className="mb-6 grid size-16 place-items-center rounded-[18px] bg-brand text-white shadow-sm">
          <ShieldCheck size={34} />
        </div>
        <p className="mb-3 font-heading text-sm font-bold tracking-[2px] text-brand">
          {t("notFound.eyebrow")}
        </p>
        <h1 className="mb-3 text-[32px]">{t("notFound.title")}</h1>
        <p className="mb-8 text-[15px] leading-7 text-muted">{t("notFound.text")}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-85"
        >
          <ArrowLeft size={17} /> {t("notFound.home")}
        </Link>
      </section>
    </main>
  );
}
