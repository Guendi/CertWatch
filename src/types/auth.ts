import type { GrantablePermission } from "@/lib/roles";

/** Signed-in user as known to server and interface; without the password hash. */
export interface AuthUser {
  id: string;
  username: string;
  email: string;
  /** Stored role key; `hasPermission` checks permissions. */
  role: string;
  /** Group the permissions come from; administrators have none. */
  groupId: string | null;
  groupName: string | null;
  /** Permissions of the group; irrelevant for administrators, who may do everything. */
  permissions: GrantablePermission[];
  /** Time of the profile picture (ms) as a version for caches; `null` if there is none. */
  avatarVersion: number | null;
}

/** User in the management area, including the end of an active lock. */
export interface ManagedUser extends AuthUser {
  /** ISO time until which sign-in is locked; `null` if the account is not locked. */
  lockedUntil: string | null;
  /** An administrator locked the account; the lock does not end by itself. */
  lockedManually: boolean;
}
