"use client";

import type { Domain } from "@/types/domain";
import { HelpDialog } from "@/components/dashboard/help-dialog";
import { Presence } from "@/components/ui/presence";
import { AddDomainDialog } from "./add-domain-dialog";
import { DeleteDomainDialog } from "./delete-domain-dialog";

/** At most one dialog of the domain list is open at a time. */
export type DashboardDialog =
  | { kind: "add" }
  | { kind: "edit"; domain: Domain }
  | { kind: "delete"; domain: Domain }
  | { kind: "help" };

export interface DomainDialogsProps {
  dialog: DashboardDialog | null;
  groups: string[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/**
 * Renders the open dialog. Every dialog type has its own Presence so that its exit animation runs
 * to completion even when the state has already been reset.
 */
export function DomainDialogs({ dialog, groups, onClose, onSuccess }: DomainDialogsProps) {
  return (
    <>
      <Presence>
        {dialog?.kind === "add" && (
          <AddDomainDialog key="add" groups={groups} onClose={onClose} onSuccess={onSuccess} />
        )}
      </Presence>
      <Presence>
        {dialog?.kind === "edit" && (
          <AddDomainDialog
            key={dialog.domain.id}
            groups={groups}
            domain={dialog.domain}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        )}
      </Presence>
      <Presence>{dialog?.kind === "help" && <HelpDialog key="help" onClose={onClose} />}</Presence>
      <Presence>
        {dialog?.kind === "delete" && (
          <DeleteDomainDialog
            key="delete"
            domain={dialog.domain}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        )}
      </Presence>
    </>
  );
}
