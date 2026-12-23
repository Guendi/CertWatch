import { db } from "../db";
import { AppError } from "../i18n/app-error";

/** Stored profile picture of a user. */
export interface AvatarRecord {
  contentType: string;
  data: Uint8Array;
  updatedAt: Date;
}

/** The profile picture of the user, or `null` if there is none. */
export function findAvatar(userId: string): Promise<AvatarRecord | null> {
  return db.userAvatar.findUnique({
    where: { userId },
    select: { contentType: true, data: true, updatedAt: true },
  });
}

/** Saves the picture and replaces an existing one; reports an account deleted in the meantime. */
export async function saveAvatar(
  userId: string,
  contentType: string,
  data: Uint8Array<ArrayBuffer>,
) {
  try {
    await db.userAvatar.upsert({
      where: { userId },
      create: { userId, contentType, data },
      update: { contentType, data },
    });
  } catch (error) {
    // P2003: foreign key violated, the account was deleted at the same time.
    if (error && typeof error === "object" && "code" in error && error.code === "P2003")
      throw new AppError("users.missing");
    throw error;
  }
}

/** Removes the profile picture; a missing picture is not an error. */
export function deleteAvatar(userId: string) {
  return db.userAvatar.deleteMany({ where: { userId } });
}
