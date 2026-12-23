"use client";

import { useState } from "react";
import { KeyRound, Lock, LockOpen, Mail, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { ActionFeedback } from "@/components/ui/action-feedback";
import { Button, IconButton } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { Panel } from "@/components/ui/panel";
import { PendingIcon } from "@/components/ui/pending-icon";
import { Portal } from "@/components/ui/portal";
import { SearchField } from "@/components/ui/search-field";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useTranslation } from "@/hooks/use-translation";
import { useUserLock } from "@/hooks/use-user-lock";
import type { Translator } from "@/lib/i18n/translate";
import { formatLogTime } from "@/lib/log-display";
import { describePermissions } from "@/lib/permission-summary";
import { isRole, ROLE_LABEL_KEYS } from "@/lib/roles";
import { filterUsers } from "@/lib/user-search";
import type { AuthUser, ManagedUser } from "@/types/auth";
import type { PermissionGroup } from "@/types/permission-group";
import { CreateUserDialog } from "./create-user-dialog";
import { DeleteUserDialog } from "./delete-user-dialog";
import { UserAccessDialog } from "./user-access-dialog";
import { UserEmailDialog } from "./user-email-dialog";
import { UserPasswordDialog } from "./user-password-dialog";

/** Dialogs that relate to an existing user. */
const USER_DIALOGS = {
  email: UserEmailDialog,
  password: UserPasswordDialog,
  delete: DeleteUserDialog,
};
/** Changing access also needs the groups and is therefore rendered separately. */
type UserDialogKind = "access" | keyof typeof USER_DIALOGS;

/** Currently open dialog; at most one at a time. */
type OpenDialog = { kind: "create" } | { kind: UserDialogKind; user: AuthUser };

export interface UserPanelProps {
  users: ManagedUser[];
  groups: PermissionGroup[];
}

/** Lists all users with role, group and permissions and offers creating, editing and deleting. */
export function UserPanel({ users, groups }: UserPanelProps) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const ownId = useCurrentUser()?.id;
  const t = useTranslation();
  const { lock, unlock, pendingId, error } = useUserLock(setMessage);
  const closeDialog = () => setDialog(null);
  const visibleUsers = filterUsers(users, query);

  return (
    <Panel className="my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0">{t("users.title")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SearchField
            label={t("users.searchLabel")}
            placeholder={t("users.searchPlaceholder")}
            value={query}
            onChange={setQuery}
          />
          <Button onClick={() => setDialog({ kind: "create" })}>
            <UserPlus size={16} /> {t("users.new")}
          </Button>
        </div>
      </div>
      <ActionFeedback message={message} pending={false} failed={false} />
      <ErrorMessage message={error} className="mx-0" />
      <ul className="mt-4 list-none divide-y divide-[#edf1ee] p-0">
        {visibleUsers.map((user) => (
          <UserListItem
            key={user.id}
            user={user}
            changingLock={pendingId === user.id}
            isOwnAccount={user.id === ownId}
            onOpen={(kind) => setDialog({ kind, user })}
            onLock={() => lock(user.id)}
            onUnlock={() => unlock(user.id)}
          />
        ))}
      </ul>
      {visibleUsers.length === 0 && (
        <p className="mt-4 mb-0 text-sm text-muted">{t("users.noSearchResult")}</p>
      )}
      {dialog && (
        <Portal>
          {dialog.kind === "create" ? (
            <CreateUserDialog groups={groups} onClose={closeDialog} onSuccess={setMessage} />
          ) : (
            <ExistingUserDialog
              dialog={dialog}
              groups={groups}
              onClose={closeDialog}
              onSuccess={setMessage}
            />
          )}
        </Portal>
      )}
    </Panel>
  );
}

interface ExistingUserDialogProps {
  dialog: { kind: UserDialogKind; user: AuthUser };
  groups: PermissionGroup[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/** Opens the dialog matching the selection for an existing user. */
function ExistingUserDialog({ dialog, groups, onClose, onSuccess }: ExistingUserDialogProps) {
  if (dialog.kind === "access")
    return (
      <UserAccessDialog
        user={dialog.user}
        groups={groups}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  const Dialog = USER_DIALOGS[dialog.kind];
  return <Dialog user={dialog.user} onClose={onClose} onSuccess={onSuccess} />;
}

/** Short description of a user's permissions for the list: the group and its permissions. */
function describeAccess(user: AuthUser, t: Translator) {
  if (user.role === "admin") return t("users.adminAllPermissions");
  const rights = describePermissions(user.permissions, t);
  return user.groupName ? `${user.groupName}: ${rights}` : rights;
}

interface UserListItemProps {
  user: ManagedUser;
  /** This account is currently being locked or unlocked. */
  changingLock: boolean;
  /** Users change their own account under "My account"; they cannot delete or lock it. */
  isOwnAccount: boolean;
  onOpen: (kind: UserDialogKind) => void;
  onLock: () => void;
  onUnlock: () => void;
}

/** A row of the user list with role, permissions, lock status and actions. */
function UserListItem({
  user,
  changingLock,
  isOwnAccount,
  onOpen,
  onLock,
  onUnlock,
}: UserListItemProps) {
  const t = useTranslation();
  const access = describeAccess(user, t);
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-semibold break-all text-ink">{user.username}</span>
        <span className="block text-xs break-all text-muted">{user.email}</span>
        <span className="mt-1 block text-xs text-muted">{access}</span>
        {user.lockedUntil && (
          <span className="mt-1 block text-xs font-semibold text-[#b46f61]">
            {user.lockedManually
              ? t("users.lockedManually")
              : t("users.lockedUntil", { time: formatLogTime(user.lockedUntil, t) })}
          </span>
        )}
      </div>
      <span className="text-xs whitespace-nowrap text-muted">
        {isRole(user.role) ? t(ROLE_LABEL_KEYS[user.role]) : user.role}
      </span>
      <IconButton
        label={t("users.editLabel", { name: user.username })}
        onClick={() => onOpen("access")}
      >
        <ShieldCheck size={15} />
      </IconButton>
      {!isOwnAccount && (
        <>
          <IconButton
            label={t("users.emailEditLabel", { name: user.username })}
            onClick={() => onOpen("email")}
          >
            <Mail size={15} />
          </IconButton>
          <IconButton
            label={t("users.passwordEditLabel", { name: user.username })}
            onClick={() => onOpen("password")}
          >
            <KeyRound size={15} />
          </IconButton>
          <IconButton
            label={t("users.deleteLabel", { name: user.username })}
            onClick={() => onOpen("delete")}
          >
            <Trash2 size={15} />
          </IconButton>
        </>
      )}
      {user.lockedUntil ? (
        <IconButton
          label={t("users.unlockLabel", { name: user.username })}
          disabled={changingLock}
          className="text-[#b46f61]"
          onClick={onUnlock}
        >
          <PendingIcon pending={changingLock} icon={LockOpen} size={15} />
        </IconButton>
      ) : (
        !isOwnAccount && (
          <IconButton
            label={t("users.lockLabel", { name: user.username })}
            disabled={changingLock}
            onClick={onLock}
          >
            <PendingIcon pending={changingLock} icon={Lock} size={15} />
          </IconButton>
        )
      )}
    </li>
  );
}
