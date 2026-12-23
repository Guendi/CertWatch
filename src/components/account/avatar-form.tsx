"use client";

import { useRef, type ChangeEvent } from "react";
import { ImageUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { Panel } from "@/components/ui/panel";
import { PendingIcon } from "@/components/ui/pending-icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useAvatar } from "@/hooks/use-avatar";
import { useTranslation } from "@/hooks/use-translation";

export interface AvatarFormProps {
  username: string;
  /** Version of the current picture; `null` if there is none. */
  avatarVersion: number | null;
  onSuccess: (message: string) => void;
}

/** Selects, replaces or removes the user's own profile picture. */
export function AvatarForm({ username, avatarVersion, onSuccess }: AvatarFormProps) {
  const t = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const { pending, error, upload, remove } = useAvatar(onSuccess);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear it so that the same file can be selected again later.
    event.target.value = "";
    if (file) void upload(file);
  }

  return (
    <Panel aria-labelledby="account-avatar-title">
      <h2 id="account-avatar-title" className="m-0">
        {t("account.avatarTitle")}
      </h2>
      <p className="text-sm text-muted">{t("account.avatarDescription")}</p>
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar
          username={username}
          avatarVersion={avatarVersion}
          className="size-20 text-[22px] font-semibold"
        />
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          aria-label={t("account.avatarInput")}
          onChange={handleChange}
        />
        <Button disabled={pending} onClick={() => input.current?.click()}>
          <PendingIcon pending={pending} icon={ImageUp} />
          {avatarVersion === null ? t("account.avatarChoose") : t("account.avatarChange")}
        </Button>
        {avatarVersion !== null && (
          <Button variant="secondary" disabled={pending} onClick={remove}>
            <Trash2 size={14} /> {t("account.avatarRemove")}
          </Button>
        )}
      </div>
      <ErrorMessage message={error} className="mx-0 mt-4 mb-0" />
    </Panel>
  );
}
