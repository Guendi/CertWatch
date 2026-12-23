"use client";

import { useState } from "react";
import { Pencil, ShieldPlus, Trash2 } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button, IconButton } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Portal } from "@/components/ui/portal";
import type { StoredCertificateTarget } from "@/types/certificate-target";
import { InternalTargetDialog } from "./internal-target-dialog";
import { DeleteInternalTargetDialog } from "./delete-internal-target-dialog";

type TargetDialog = { kind: "add" } | { kind: "edit" | "delete"; target: StoredCertificateTarget };

/** Manages the stored internal targets; saving or revoking applies to every new check. */
export function InternalTargetPanel({ targets }: { targets: StoredCertificateTarget[] }) {
  const [dialog, setDialog] = useState<TargetDialog | null>(null);
  const [message, setMessage] = useState("");
  const t = useTranslation();
  const close = () => setDialog(null);
  return (
    <Panel className="my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0">{t("allowlist.title")}</h2>
        <Button onClick={() => setDialog({ kind: "add" })}>
          <ShieldPlus size={16} />
          {t("allowlist.add")}
        </Button>
      </div>
      <p className="text-sm text-muted">{t("allowlist.description")}</p>
      <p className="text-sm text-muted">{t("allowlist.accessHint")}</p>
      <ActionFeedback message={message} pending={false} failed={false} />
      {targets.length === 0 ? (
        <p className="text-sm text-muted">{t("allowlist.empty")}</p>
      ) : (
        <ul className="mt-4 list-none divide-y divide-solid divide-line p-0">
          {targets.map((target) => (
            <InternalTargetRow
              key={target.id}
              target={target}
              onEdit={() => setDialog({ kind: "edit", target })}
              onDelete={() => setDialog({ kind: "delete", target })}
            />
          ))}
        </ul>
      )}
      {dialog && (
        <Portal>
          {dialog.kind === "delete" ? (
            <DeleteInternalTargetDialog
              target={dialog.target}
              onClose={close}
              onSuccess={setMessage}
            />
          ) : (
            <InternalTargetDialog
              target={dialog.kind === "edit" ? dialog.target : undefined}
              onClose={close}
              onSuccess={setMessage}
            />
          )}
        </Portal>
      )}
    </Panel>
  );
}

/** An internal target with visible host/port/IP binding and separate edit and delete actions. */
function InternalTargetRow({
  target,
  onEdit,
  onDelete,
}: {
  target: StoredCertificateTarget;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslation();
  const name = `${target.hostname}:${target.port}`;
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1 break-all">
        <div className="text-sm font-semibold text-ink">{name}</div>
        <div className="text-xs text-muted">{target.addresses.join(", ")}</div>
      </div>
      <IconButton label={t("allowlist.editLabel", { target: name })} onClick={onEdit}>
        <Pencil size={15} />
      </IconButton>
      <IconButton label={t("allowlist.deleteLabel", { target: name })} onClick={onDelete}>
        <Trash2 size={15} />
      </IconButton>
    </li>
  );
}
