import type { ReactNode } from "react";

export interface ProviderGroupProps {
  /** Only the fields of the selected delivery method are visible. */
  show: boolean;
  children: ReactNode;
}

/**
 * Hides the fields of other delivery methods but still submits them so that nothing is lost on
 * save. `contents` lets the fields take part in the form's grid.
 */
export function ProviderGroup({ show, children }: ProviderGroupProps) {
  return (
    <div hidden={!show} className={show ? "contents" : undefined}>
      {children}
    </div>
  );
}
