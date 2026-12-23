import Link from "next/link";
import { getTranslator } from "@/lib/i18n/server";

/** Link back to the sign-in page below the cards shown without sign-in. */
export async function BackToLoginLink() {
  const t = await getTranslator();
  return (
    <p className="mt-5 mb-0 text-center text-sm">
      <Link href="/login" className="text-brand hover:underline">
        {t("passwordReset.backToLogin")}
      </Link>
    </p>
  );
}
