import type { AuthUser } from "../types/auth";
import { deleteAvatar, saveAvatar } from "./data/avatars";
import { AppError } from "./i18n/app-error";
import { avatarSchema, type AvatarType } from "./schemas/avatar";
import { parseInput } from "./validation";

/** Leading bytes that reliably identify the file formats. */
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

function startsWith(bytes: Uint8Array, signature: number[], offset = 0) {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/**
 * Determines the format from the first bytes. The type reported by the browser can be forged at
 * will; only what the bytes identify as PNG, JPEG or WebP is served.
 */
export function detectImageType(bytes: Uint8Array): AvatarType | null {
  if (startsWith(bytes, PNG_SIGNATURE)) return "image/png";
  if (startsWith(bytes, JPEG_SIGNATURE)) return "image/jpeg";
  const isRiff = startsWith(bytes, [0x52, 0x49, 0x46, 0x46]);
  const isWebp = startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  return isRiff && isWebp ? "image/webp" : null;
}

/** Saves the profile picture of the signed-in user; an error belongs to the field "avatar". */
export async function changeOwnAvatar(user: AuthUser, input: unknown) {
  const { avatar } = parseInput(avatarSchema, input);
  const data = new Uint8Array(await avatar.arrayBuffer());
  const contentType = detectImageType(data);
  if (!contentType) throw new AppError("avatar.typeInvalid", undefined, "avatar");
  await saveAvatar(user.id, contentType, data);
}

/** Removes the profile picture of the signed-in user. */
export async function removeOwnAvatar(user: AuthUser) {
  await deleteAvatar(user.id);
}
