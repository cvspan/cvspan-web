import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPublicPasswordPage } from "../auth.config";

describe("isPublicPasswordPage", () => {
  it("lets the password pages through with or without the /portal prefix", () => {
    assert.equal(isPublicPasswordPage("/forgot-password"), true);
    assert.equal(isPublicPasswordPage("/set-password"), true);
    assert.equal(isPublicPasswordPage("/portal/forgot-password"), true);
    assert.equal(isPublicPasswordPage("/portal/set-password"), true);
  });

  it("keeps everything else behind sign-in", () => {
    assert.equal(isPublicPasswordPage("/"), false);
    assert.equal(isPublicPasswordPage("/portal/people"), false);
    assert.equal(isPublicPasswordPage("/portal/settings/forgot-password"), false);
  });
});
