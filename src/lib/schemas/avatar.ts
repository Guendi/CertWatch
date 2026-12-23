import { z } from "zod";

/** Upper limit of the stored picture; the browser scales it down to a few kilobytes first. */
export const AVATAR_MAX_BYTES = 256 * 1024;
/** Edge length in pixels to which the browser crops the picture as a square. */
export const AVATAR_EDGE_PIXELS = 256;
/** Allowed image formats; SVG is deliberately excluded because it can contain scripts. */
export const AVATAR_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;
export type AvatarType = (typeof AVATAR_TYPES)[number];

/** Uploaded profile picture: a non-empty image file of limited size in an allowed format. */
export const avatarSchema = z.object({
  avatar: z
    .file({ error: "avatar.required" })
    .min(1, { error: "avatar.required" })
    .max(AVATAR_MAX_BYTES, { error: "avatar.tooLarge" })
    .mime([...AVATAR_TYPES], { error: "avatar.typeInvalid" }),
});
