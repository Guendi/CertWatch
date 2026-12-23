import { cn } from "@/lib/utils";

export interface UserAvatarProps {
  username: string;
  /** Version of the profile picture; `null` if there is none and initials are shown. */
  avatarVersion: number | null;
  /** Size and font, e.g. `size-8 text-[10px]`. */
  className?: string;
}

/**
 * The signed-in user's profile picture or initials. Purely decorative, the name is shown next to
 * it.
 */
export function UserAvatar({ username, avatarVersion, className }: UserAvatarProps) {
  const style = "grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#ece9e3]";
  if (avatarVersion !== null) {
    return (
      // The version in the address reloads the picture after every change.
      <img
        src={`/api/avatar?v=${avatarVersion}`}
        alt=""
        className={cn(style, "object-cover", className)}
      />
    );
  }
  return (
    <span aria-hidden="true" className={cn(style, "text-[#8e8575] uppercase", className)}>
      {username.slice(0, 2)}
    </span>
  );
}
