import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import { changeOwnAvatar, detectImageType, removeOwnAvatar } from "../../src/lib/avatar";
import { AVATAR_MAX_BYTES, avatarSchema } from "../../src/lib/schemas/avatar";
import { parseInput } from "../../src/lib/validation";
import type { AuthUser } from "../../src/types/auth";
import { callArgument, replaceMethod } from "./db-mock";

const USER: AuthUser = {
  id: "u1",
  username: "anna",
  email: "anna@example.ch",
  role: "user",
  groupId: null,
  groupName: null,
  permissions: [],
  avatarVersion: null,
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];

/** Image file as uploaded by the browser. */
function imageFile(bytes: number[], type: string) {
  return new File([new Uint8Array(bytes)], "avatar", { type });
}

/** Accepts the image the action wants to save without touching the database. */
function mockUpsert(t: Parameters<typeof replaceMethod>[0]) {
  return replaceMethod(t, db.userAvatar, "upsert", async () => ({}));
}

test("The image format is detected from the bytes, not from the declared type", () => {
  assert.equal(detectImageType(new Uint8Array(PNG)), "image/png");
  assert.equal(detectImageType(new Uint8Array(JPEG)), "image/jpeg");
  assert.equal(detectImageType(new Uint8Array(WEBP)), "image/webp");
  assert.equal(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(detectImageType(new Uint8Array(0)), null);
});

test("A RIFF file that is not WebP is not detected as an image", () => {
  const wave = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45];

  assert.equal(detectImageType(new Uint8Array(wave)), null);
});

test("The profile picture is saved with the type detected from the bytes", async (t) => {
  const upsert = mockUpsert(t);

  await changeOwnAvatar(USER, { avatar: imageFile(PNG, "image/png") });

  const { create } = callArgument<{ create: { userId: string; contentType: string } }>(upsert);
  assert.equal(create.userId, "u1");
  assert.equal(create.contentType, "image/png");
});

test("A wrongly declared type changes nothing: what the bytes are is what gets saved", async (t) => {
  const upsert = mockUpsert(t);

  await changeOwnAvatar(USER, { avatar: imageFile(JPEG, "image/png") });

  assert.equal(
    callArgument<{ create: { contentType: string } }>(upsert).create.contentType,
    "image/jpeg",
  );
});

test("A file that is not an image is rejected despite its image type", async (t) => {
  const upsert = mockUpsert(t);
  const script = Array.from(new TextEncoder().encode("<script>alert(1)</script>"));

  await assert.rejects(changeOwnAvatar(USER, { avatar: imageFile(script, "image/png") }), {
    key: "avatar.typeInvalid",
    field: "avatar",
  });
  assert.equal(upsert.mock.callCount(), 0);
});

test("An SVG is already rejected by its declared type", async () => {
  await assert.rejects(
    changeOwnAvatar(USER, { avatar: imageFile([0x3c, 0x73], "image/svg+xml") }),
    { key: "avatar.typeInvalid", field: "avatar" },
  );
});

test("An empty or missing picture is rejected", async () => {
  await assert.rejects(changeOwnAvatar(USER, { avatar: imageFile([], "image/png") }), {
    key: "avatar.required",
  });
  await assert.rejects(changeOwnAvatar(USER, {}), { field: "avatar" });
  await assert.rejects(changeOwnAvatar(USER, { avatar: "not a picture" }), { field: "avatar" });
});

test("A picture that is too large is rejected", () => {
  const tooLarge = imageFile(new Array(AVATAR_MAX_BYTES + 1).fill(0), "image/png");

  assert.throws(() => parseInput(avatarSchema, { avatar: tooLarge }), {
    key: "avatar.tooLarge",
    field: "avatar",
  });
});

test("Removing deletes only the picture of the signed-in user", async (t) => {
  const remove = replaceMethod(t, db.userAvatar, "deleteMany", async () => ({ count: 1 }));

  await removeOwnAvatar(USER);

  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, { userId: "u1" });
});
