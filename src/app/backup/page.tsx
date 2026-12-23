import { permanentRedirect } from "next/navigation";

/** Former address of import / export; redirects so that existing bookmarks keep working. */
export default function BackupPage() {
  permanentRedirect("/settings");
}
