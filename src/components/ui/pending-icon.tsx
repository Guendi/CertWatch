import { LoaderCircle, type LucideIcon } from "lucide-react";

export interface PendingIconProps {
  /** While an action is running, a spinner is shown instead of the icon. */
  pending: boolean;
  icon: LucideIcon;
  size?: number;
}

/** Action icon that is replaced by a spinner while an action is running. */
export function PendingIcon({ pending, icon: Icon, size = 16 }: PendingIconProps) {
  return pending ? <LoaderCircle size={size} className="animate-spin" /> : <Icon size={size} />;
}
