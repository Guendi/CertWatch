"use client";

import { useState, useTransition } from "react";
import { changeAvatar, removeAvatar } from "@/app/account/actions";
import { useActionForm } from "@/hooks/use-action-form";
import { useTranslation } from "@/hooks/use-translation";
import { squareImageBlob } from "@/lib/image-resize";
import { AVATAR_EDGE_PIXELS, avatarSchema } from "@/lib/schemas/avatar";

/**
 * Uploads and removes the user's own profile picture. The selected image is cropped to a square and
 * scaled down in the browser; the server still validates it completely.
 */
export function useAvatar(onSuccess: (message: string) => void) {
  const t = useTranslation();
  const [pickError, setPickError] = useState("");
  const [removeError, setRemoveError] = useState("");
  const [removing, startRemoving] = useTransition();
  const form = useActionForm(avatarSchema, changeAvatar, onSuccess);

  /** Scales down the selected file and uploads it. */
  async function upload(file: File) {
    setPickError("");
    setRemoveError("");
    let blob: Blob;
    try {
      blob = await squareImageBlob(file, AVATAR_EDGE_PIXELS);
    } catch {
      setPickError(t("avatar.unreadable"));
      return;
    }
    const extension = blob.type === "image/webp" ? "webp" : "png";
    form.submit({ avatar: new File([blob], `avatar.${extension}`, { type: blob.type }) });
  }

  /** Removes the profile picture; the initials take its place again. */
  function remove() {
    setPickError("");
    setRemoveError("");
    startRemoving(async () => {
      const result = await removeAvatar();
      if (result.error) setRemoveError(result.error);
      else onSuccess(result.success ?? "");
    });
  }

  return {
    pending: form.pending || removing,
    error: pickError || form.fields.errors.avatar || form.error || removeError,
    upload,
    remove,
  };
}
