import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ActionFeedbackProps {
  /** Without a message nothing is shown. */
  message: string;
  pending: boolean;
  failed: boolean;
}

/** Shows progress, success or errors visibly and announces them to screen readers. */
export function ActionFeedback({ message, pending, failed }: ActionFeedbackProps) {
  if (!message) return null;
  const Icon = pending ? LoaderCircle : failed ? AlertCircle : CheckCircle2;
  return (
    <div
      role={failed ? "alert" : "status"}
      className={cn(
        "my-4 flex items-center gap-2 rounded-lg border border-solid p-3 text-sm",
        failed
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-[#bdd4c3] bg-[#e0ede3] text-[#355d46]",
      )}
    >
      <Icon size={18} className={cn("shrink-0", pending && "animate-spin")} />
      {message}
    </div>
  );
}
