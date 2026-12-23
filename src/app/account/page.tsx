import { AccountPanel } from "@/components/account/account-panel";
import { SettingsScreen } from "@/components/layout/settings-screen";
import { requireUser } from "@/lib/auth";
import { countDomains } from "@/lib/data/domains";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * "My account": every signed-in user changes their profile picture, email address and password
 * here.
 */
export default async function AccountPage() {
  const [user, domainCount] = await Promise.all([requireUser(), countDomains()]);
  return (
    <SettingsScreen page="account" domainCount={domainCount}>
      <AccountPanel
        username={user.username}
        email={user.email}
        avatarVersion={user.avatarVersion}
      />
    </SettingsScreen>
  );
}
