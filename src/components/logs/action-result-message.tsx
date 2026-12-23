import type { ActionResult } from "@/types/settings";

export interface ActionResultMessageProps {
  result: ActionResult;
}

/** Short feedback from a server action, read aloud; without a message nothing is shown. */
export function ActionResultMessage({ result }: ActionResultMessageProps) {
  const message = result.error ?? result.success;
  if (!message) return null;
  return <p role="status">{message}</p>;
}
