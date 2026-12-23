"use client";

import { useState } from "react";
import { Pencil, ShieldPlus, Trash2 } from "lucide-react";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button, IconButton } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Portal } from "@/components/ui/portal";
import { useTranslation } from "@/hooks/use-translation";
import { describePermissions } from "@/lib/permission-summary";
import type { PermissionGroup } from "@/types/permission-group";
import { DeletePermissionGroupDialog } from "./delete-permission-group-dialog";
import { PermissionGroupDialog } from "./permission-group-dialog";

/** Currently open dialog; at most one at a time. */
type OpenDialog = { kind: "create" } | { kind: "edit" | "delete"; group: PermissionGroup };

export interface PermissionGroupPanelProps {
  groups: PermissionGroup[];
}

/**
 * Lists the permission groups with their member count and offers creating, editing and deleting.
 */
export function PermissionGroupPanel({ groups }: PermissionGroupPanelProps) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState("");
  const t = useTranslation();
  const closeDialog = () => setDialog(null);

  return (
    <Panel className="my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0">{t("permissionGroup.title")}</h2>
        <Button onClick={() => setDialog({ kind: "create" })}>
          <ShieldPlus size={16} /> {t("permissionGroup.new")}
        </Button>
      </div>
      <ActionFeedback message={message} pending={false} failed={false} />
      {groups.length === 0 ? (
        <p className="mt-4 mb-0 text-sm text-muted">{t("permissionGroup.empty")}</p>
      ) : (
        <ul className="mt-4 list-none divide-y divide-solid divide-[#edf1ee] p-0">
          {groups.map((group) => (
            <PermissionGroupListItem
              key={group.id}
              group={group}
              onOpen={(kind) => setDialog({ kind, group })}
            />
          ))}
        </ul>
      )}
      {dialog && (
        <Portal>
          {dialog.kind === "delete" ? (
            <DeletePermissionGroupDialog
              group={dialog.group}
              onClose={closeDialog}
              onSuccess={setMessage}
            />
          ) : (
            <PermissionGroupDialog
              group={dialog.kind === "edit" ? dialog.group : undefined}
              onClose={closeDialog}
              onSuccess={setMessage}
            />
          )}
        </Portal>
      )}
    </Panel>
  );
}

interface PermissionGroupListItemProps {
  group: PermissionGroup;
  onOpen: (kind: "edit" | "delete") => void;
}

/** A row of the group list with permissions, member count and actions. */
function PermissionGroupListItem({ group, onOpen }: PermissionGroupListItemProps) {
  const t = useTranslation();
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-semibold break-all text-ink">{group.name}</span>
        <span className="mt-1 block text-xs text-muted">
          {describePermissions(group.permissions, t)}
        </span>
      </div>
      <span className="text-xs whitespace-nowrap text-muted">
        {t("permissionGroup.members", { count: group.memberCount })}
      </span>
      <IconButton
        label={t("permissionGroup.editLabel", { name: group.name })}
        onClick={() => onOpen("edit")}
      >
        <Pencil size={15} />
      </IconButton>
      <IconButton
        label={t("permissionGroup.deleteLabel", { name: group.name })}
        onClick={() => onOpen("delete")}
      >
        <Trash2 size={15} />
      </IconButton>
    </li>
  );
}
