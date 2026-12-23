import { cn } from "@/lib/utils";

export interface ErrorMessageProps {
  /** Without a message nothing is shown. */
  message: string;
  className?: string;
}

/** Outputs an error message visibly and as an accessible live message. */
export function ErrorMessage({ message, className }: ErrorMessageProps) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "mx-6 my-3 rounded-md bg-[#fcf0ed] p-3 text-[11px] leading-[1.6] wrap-anywhere text-[#b46f61]",
        className,
      )}
    >
      {message}
    </div>
  );
}
