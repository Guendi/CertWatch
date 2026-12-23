"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Button } from "@/components/ui/button";

/** Reloads the server data of the current page without reloading the page itself. */
export function LogRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = useTranslation();
  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw size={16} className={pending ? "animate-spin" : undefined} />
      {t(pending ? "common.loading" : "common.refresh")}
    </Button>
  );
}
