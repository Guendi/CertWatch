"use client";

import { useState } from "react";
import { FolderPlus, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button, IconButton } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Portal } from "@/components/ui/portal";
import { DeleteGroupDialog } from "./delete-group-dialog";
import { GroupNameDialog } from "./group-name-dialog";

/** Group with the number of domains assigned to it. */
export interface GroupSummary {
  name: string;
  domainCount: number;
}

/** Currently open dialog; at most one at a time. */
type GroupDialog =
  | { kind: "create" }
  | { kind: "rename"; group: GroupSummary }
  | { kind: "delete"; group: GroupSummary };

export interface GroupPanelProps {
  groups: GroupSummary[];
}

/** Lists all groups with their domain count and offers creating, renaming and deleting. */
export function GroupPanel({ groups }: GroupPanelProps) {
  const [dialog, setDialog] = useState<GroupDialog | null>(null);
  const [message, setMessage] = useState("");
  const t = useTranslation();
  const closeDialog = () => setDialog(null);

  return (
    <Panel className="my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0">{t("groups.title")}</h2>
        <Button onClick={() => setDialog({ kind: "create" })}>
          <FolderPlus size={16} /> {t("groups.new")}
        </Button>
      </div>
      <ActionFeedback message={message} pending={false} failed={false} />
      {groups.length === 0 ? (
        <p className="text-sm text-muted">{t("groups.empty")}</p>
      ) : (
        <ul className="mt-4 list-none divide-y divide-solid divide-[#edf1ee] p-0">
          {groups.map((group) => (
            <GroupListItem
              key={group.name}
              group={group}
              onRename={() => setDialog({ kind: "rename", group })}
              onDelete={() => setDialog({ kind: "delete", group })}
            />
          ))}
        </ul>
      )}
      {dialog && (
        <Portal>
          {dialog.kind === "delete" ? (
            <DeleteGroupDialog
              group={dialog.group.name}
              domainCount={dialog.group.domainCount}
              groups={groups.map((group) => group.name)}
              onClose={closeDialog}
              onSuccess={setMessage}
            />
          ) : (
            <GroupNameDialog
              group={dialog.kind === "rename" ? dialog.group.name : undefined}
              onClose={closeDialog}
              onSuccess={setMessage}
            />
          )}
        </Portal>
      )}
    </Panel>
  );
}

interface GroupListItemProps {
  group: GroupSummary;
  onRename: () => void;
  onDelete: () => void;
}

/** A row of the group list with the domain count and the rename and delete actions. */
function GroupListItem({ group, onRename, onDelete }: GroupListItemProps) {
  const t = useTranslation();
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="min-w-0 flex-1 text-sm font-semibold break-all text-ink">{group.name}</span>
      <span className="text-xs whitespace-nowrap text-muted">
        {t("common.domainCount", { count: group.domainCount })}
      </span>
      <IconButton label={t("groups.renameLabel", { name: group.name })} onClick={onRename}>
        <Pencil size={15} />
      </IconButton>
      <IconButton
        label={t("groups.deleteLabel", { name: group.name })}
        onClick={onDelete}
        className="hover:bg-[#fbefec] hover:text-[#b75449]"
      >
        <Trash2 size={15} />
      </IconButton>
    </li>
  );
}
