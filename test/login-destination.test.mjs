import assert from "node:assert/strict";
import { test } from "node:test";
import { isLoginDestination } from "../src/lib/auth/login-destination.ts";

test("allows only approved internal login destinations", () => {
  assert.equal(isLoginDestination("/profil/jadi-teknisi"), true);
  assert.equal(isLoginDestination("/profil/post/baru"), true);
  assert.equal(
    isLoginDestination("/forum/123e4567-e89b-12d3-a456-426614174000"),
    true,
  );
});

test("rejects external and malformed login destinations", () => {
  for (const destination of [
    "https://example.com",
    "//example.com",
    "/forum/not-a-uuid",
    "/forum/123e4567-e89b-12d3-a456-426614174000/extra",
  ]) {
    assert.equal(isLoginDestination(destination), false);
  }
});
