import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteEmail, resetEmail } from "./email-templates";
import {
  INVITE_LINK_MS,
  RESET_LINK_MS,
  hashLinkSecret,
  linkExpiry,
  linkIsUsable,
  looksLikeLinkSecret,
  newLinkSecret,
} from "./password-link-rules";

describe("link secrets", () => {
  it("are long, URL-safe and different every time", () => {
    const a = newLinkSecret();
    const b = newLinkSecret();
    assert.notEqual(a, b);
    assert.ok(looksLikeLinkSecret(a));
    assert.match(a, /^[A-Za-z0-9_-]+$/);
  });

  it("are stored as a hash that is not the secret and always the same for the same secret", () => {
    const secret = newLinkSecret();
    assert.notEqual(hashLinkSecret(secret), secret);
    assert.equal(hashLinkSecret(secret), hashLinkSecret(secret));
    assert.notEqual(hashLinkSecret(secret), hashLinkSecret(newLinkSecret()));
    assert.match(hashLinkSecret(secret), /^[a-f0-9]{64}$/);
  });

  it("turn away junk in the address before any lookup", () => {
    assert.equal(looksLikeLinkSecret(""), false);
    assert.equal(looksLikeLinkSecret("abc"), false);
    assert.equal(looksLikeLinkSecret("' or 1=1 --"), false);
    assert.equal(looksLikeLinkSecret(`${newLinkSecret()}x`), false);
  });
});

describe("link lifetime", () => {
  const now = Date.UTC(2026, 10, 30, 12, 0, 0);

  it("an invitation lasts a week and a reset an hour", () => {
    assert.equal(linkExpiry("invite", now).getTime() - now, INVITE_LINK_MS);
    assert.equal(linkExpiry("reset", now).getTime() - now, RESET_LINK_MS);
    assert.equal(INVITE_LINK_MS, 7 * 24 * 60 * 60_000);
    assert.equal(RESET_LINK_MS, 60 * 60_000);
  });

  it("works once, until it expires", () => {
    const fresh = { usedAt: null, expiresAt: linkExpiry("reset", now) };
    assert.equal(linkIsUsable(fresh, now), true);
    assert.equal(linkIsUsable(fresh, now + RESET_LINK_MS - 1), true);
    assert.equal(linkIsUsable(fresh, now + RESET_LINK_MS), false);
    assert.equal(linkIsUsable({ ...fresh, usedAt: new Date(now) }, now), false);
  });
});

describe("emails", () => {
  const url = "https://www.cvspan.com/portal/set-password?token=abc";

  it("the invitation names who invited them and carries the link in both the text and the button", () => {
    const mail = inviteEmail({ name: "Ada Obi", url, invitedBy: "Moses Arfo" });
    assert.match(mail.subject, /invited/i);
    assert.match(mail.text, /Hello Ada, Moses Arfo has added you/);
    assert.ok(mail.text.includes(url));
    assert.ok(mail.html.includes(`href="${url}"`));
    assert.match(mail.text, /7 days/);
  });

  it("the reset says it lasts an hour and that ignoring it changes nothing", () => {
    const mail = resetEmail({ name: "Chioma Eze", url });
    assert.match(mail.text, /1 hour/);
    assert.match(mail.text, /stays as it is/);
    assert.ok(mail.html.includes(`href="${url}"`));
  });

  it("escapes names so a name cannot inject markup", () => {
    const mail = inviteEmail({ name: '<img src=x onerror=alert(1)> Eve', url, invitedBy: '"><script>x</script>' });
    // The email has its own logo and social images; only an <img> that came from the name is a problem.
    assert.ok(!mail.html.includes("<img src=x"));
    assert.ok(mail.html.includes("&lt;img"));
    assert.ok(!mail.html.includes("<script>"));
    assert.ok(mail.html.includes("&lt;script&gt;"));
  });

  it("uses no long dashes in what people read", () => {
    const mail = inviteEmail({ name: "Ada Obi", url, invitedBy: "Moses Arfo" });
    assert.ok(!/[–—]/.test(mail.text));
    assert.ok(!/[–—]/.test(resetEmail({ name: "Ada Obi", url }).text));
  });
});
