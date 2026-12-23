"use client";

import { useState } from "react";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { AvatarForm } from "./avatar-form";
import { EmailForm } from "./email-form";
import { PasswordForm } from "./password-form";

export interface AccountPanelProps {
  username: string;
  /** The signed-in user's current email address as the default value. */
  email: string;
  /** Version of the profile picture; `null` if there is none. */
  avatarVersion: number | null;
}

/**
 * "My account": change profile picture, email address and password; the success message is shared
 * by all forms.
 */
export function AccountPanel({ username, email, avatarVersion }: AccountPanelProps) {
  const [message, setMessage] = useState("");
  return (
    <div className="my-6 max-w-5xl space-y-6">
      <ActionFeedback message={message} pending={false} failed={false} />
      <AvatarForm username={username} avatarVersion={avatarVersion} onSuccess={setMessage} />
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <EmailForm email={email} onSuccess={setMessage} />
        <PasswordForm onSuccess={setMessage} />
      </div>
    </div>
  );
}
