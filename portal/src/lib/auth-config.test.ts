import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPublicNewsletterPage, isPublicPasswordPage } from "../auth.config";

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

describe("isPublicNewsletterPage", () => {
  it("lets the emailed newsletter links through with or without the /portal prefix", () => {
    assert.equal(isPublicNewsletterPage("/newsletter/confirm"), true);
    assert.equal(isPublicNewsletterPage("/newsletter/unsubscribe"), true);
    assert.equal(isPublicNewsletterPage("/portal/newsletter/confirm"), true);
    assert.equal(isPublicNewsletterPage("/portal/newsletter/unsubscribe"), true);
  });

  it("keeps the admin newsletter pages behind sign-in", () => {
    assert.equal(isPublicNewsletterPage("/newsletter"), false);
    assert.equal(isPublicNewsletterPage("/portal/newsletter"), false);
    assert.equal(isPublicNewsletterPage("/portal/newsletter/new"), false);
    assert.equal(isPublicNewsletterPage("/portal/newsletter/abc/confirm"), false);
  });
});
