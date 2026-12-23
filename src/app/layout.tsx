import type { Metadata } from "next";
import type { ReactNode } from "react";
import { UserProvider } from "@/components/auth/user-provider";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { getCurrentUser } from "@/lib/auth";
import { getLocale, getTranslator } from "@/lib/i18n/server";
import "./globals.css";

/** Title and description in the selected language. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator();
  return { title: t("meta.title"), description: t("meta.description") };
}

interface RootLayoutProps {
  readonly children: ReactNode;
}

/** Shared HTML skeleton with the selected language and global Tailwind styles. */
export default async function RootLayout({ children }: RootLayoutProps) {
  const [locale, user] = await Promise.all([getLocale(), getCurrentUser()]);
  return (
    <html lang={locale}>
      <body>
        <I18nProvider locale={locale}>
          <UserProvider user={user}>{children}</UserProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
