import { authorizeRequest } from "@/lib/auth";
import { findAvatar } from "@/lib/data/avatars";

export const runtime = "nodejs";

/** Security headers: the image is never interpreted as anything else and cannot load anything. */
const IMAGE_HEADERS = {
  "Cache-Control": "private, no-cache",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};

/** Serves the signed-in user's profile picture; other users' pictures are not available here. */
export async function GET(request: Request) {
  const access = await authorizeRequest();
  if (access instanceof Response) return access;
  const avatar = await findAvatar(access.id);
  if (!avatar) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const etag = `"${avatar.updatedAt.getTime()}"`;
  if (request.headers.get("if-none-match") === etag)
    return new Response(null, { status: 304, headers: { ...IMAGE_HEADERS, ETag: etag } });
  return new Response(new Uint8Array(avatar.data), {
    headers: { ...IMAGE_HEADERS, "Content-Type": avatar.contentType, ETag: etag },
  });
}
