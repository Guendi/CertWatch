import type { AuthUser } from "../types/auth";

/** Users whose name, email address or group contains the search text, regardless of case. */
export function filterUsers<User extends Pick<AuthUser, "username" | "email" | "groupName">>(
  users: User[],
  query: string,
): User[] {
  const search = query.trim().toLowerCase();
  return users.filter(({ username, email, groupName }) =>
    [username, email, groupName ?? ""].some((text) => text.toLowerCase().includes(search)),
  );
}
