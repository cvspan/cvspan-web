import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CONFIRM_RESEND_MS,
  canResendConfirmation,
  chunk,
  normalizeEmail,
  readToken,
  signToken,
  summarise,
} from "./newsletter";

const SECRET = "a-long-test-secret";
const ID = "3f2b8c1e-5d4a-4c8e-9b7a-1e2d3c4b5a69";

describe("normalizeEmail", () => {
  it("trims and lowercases a real address", () => {
    assert.equal(normalizeEmail("  Ada@Example.COM "), "ada@example.com");
  });

  it("turns away things that cannot be an address", () => {
    for (const bad of ["", "ada", "ada@", "@example.com", "ada@example", "a b@example.com", 42, null, undefined]) {
      assert.equal(normalizeEmail(bad), null, String(bad));
    }
    assert.equal(normalizeEmail(`${"a".repeat(250)}@example.com`), null);
  });
});

describe("signed links", () => {
  it("give back the subscriber they were made for", () => {
    assert.equal(readToken(signToken(ID, "confirm", SECRET), "confirm", SECRET), ID);
    assert.equal(readToken(signToken(ID, "unsubscribe", SECRET), "unsubscribe", SECRET), ID);
  });

  it("do not work for a different purpose", () => {
    assert.equal(readToken(signToken(ID, "confirm", SECRET), "unsubscribe", SECRET), null);
  });

  it("cannot be edited into someone else's link", () => {
    const other = "9a8b7c6d-1111-4222-8333-444455556666";
    const token = signToken(ID, "unsubscribe", SECRET);
    assert.equal(readToken(`${other}.${token.split(".")[1]}`, "unsubscribe", SECRET), null);
  });

  it("do not work with a different secret", () => {
    assert.equal(readToken(signToken(ID, "confirm", SECRET), "confirm", "another-secret"), null);
  });

  it("turn away junk", () => {
    for (const bad of ["", "abc", ".", `${ID}.`, `${ID}.short`, "' or 1=1 --", 7, null, undefined]) {
      assert.equal(readToken(bad, "confirm", SECRET), null, String(bad));
    }
  });
});

describe("confirmation emails", () => {
  it("are not sent again straight away", () => {
    const sent = new Date(Date.UTC(2026, 11, 6, 12, 0, 0));
    assert.equal(canResendConfirmation(null), true);
    assert.equal(canResendConfirmation(sent, sent.getTime() + CONFIRM_RESEND_MS - 1), false);
    assert.equal(canResendConfirmation(sent, sent.getTime() + CONFIRM_RESEND_MS), true);
  });
});

describe("chunk and summarise", () => {
  it("split a list into groups of at most the size", () => {
    assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(chunk([], 2), []);
    assert.equal(chunk(Array.from({ length: 250 }, (_, i) => i)).length, 3);
  });

  it("count subscribers by status", () => {
    const counts = summarise([
      { status: "subscribed" },
      { status: "subscribed" },
      { status: "pending" },
      { status: "unsubscribed" },
    ]);
    assert.deepEqual(counts, { subscribed: 2, pending: 1, unsubscribed: 1, total: 4 });
  });
});

describe("newsletter emails", async () => {
  const { confirmSubscriptionEmail, htmlToText, issueEmail, styleEmailHtml } = await import("./email-templates");

  it("the confirmation email carries the link, as a button and as text", () => {
    const url = "https://engine.cvspan.com/portal/newsletter/confirm?token=abc";
    const mail = confirmSubscriptionEmail({ url });
    assert.match(mail.html, /Confirm subscription/);
    assert.ok(mail.html.includes(`href="${url}"`));
    assert.ok(mail.text.includes(url));
  });

  it("an issue puts the look of the email on the editor's text", () => {
    const styled = styleEmailHtml('<p>Hello</p><h2>Big</h2><a href="https://cvspan.com">site</a><p style="text-align:center">mid</p>');
    assert.match(styled, /<p style="margin:0 0 16px[^"]*">Hello<\/p>/);
    assert.match(styled, /<h2 style="[^"]*font-weight:700/);
    assert.match(styled, /<a href="https:\/\/cvspan.com" style="color:#1A1AFF/);
    assert.match(styled, /<p style="margin:0 0 16px[^"]*;text-align:center">mid<\/p>/);
  });

  it("an issue has the subject, the unsubscribe link and a plain text copy", () => {
    const unsubscribeUrl = "https://engine.cvspan.com/portal/newsletter/unsubscribe?token=xyz";
    const mail = issueEmail({
      subject: "December news",
      preview: "What we shipped",
      bodyHtml: '<p>Hello <strong>there</strong></p><ul><li>One</li><li>Two</li></ul><p><a href="https://cvspan.com/blog">Read more</a></p>',
      unsubscribeUrl,
      portalUrl: "https://engine.cvspan.com/portal",
    });
    assert.match(mail.html, /<h1[^>]*>December news<\/h1>/);
    assert.ok(mail.html.includes(`href="${unsubscribeUrl}"`));
    assert.ok(mail.html.includes("What we shipped"));
    assert.ok(mail.text.includes(unsubscribeUrl));
    assert.ok(mail.text.includes("Hello there"));
    assert.ok(mail.text.includes("- One"));
    assert.ok(mail.text.includes("Read more (https://cvspan.com/blog)"));
  });

  it("the subject is escaped in the HTML", () => {
    const mail = issueEmail({
      subject: "<script>alert(1)</script>",
      preview: "",
      bodyHtml: "<p>x</p>",
      unsubscribeUrl: "https://example.com/u",
      portalUrl: "https://engine.cvspan.com/portal",
    });
    assert.ok(!mail.html.includes("<script>alert(1)</script>"));
    assert.ok(mail.html.includes("&lt;script&gt;"));
  });

  it("htmlToText keeps paragraphs apart and decodes entities", () => {
    assert.equal(htmlToText("<p>One &amp; two</p><p>Three</p>"), "One & two\n\nThree");
  });
});

describe("application received email", async () => {
  const { applicationReceivedEmail } = await import("./email-templates");

  it("names the role, links to it and has no password wording", () => {
    const mail = applicationReceivedEmail({
      name: "Ada Obi",
      jobTitle: "Community Volunteer",
      jobUrl: "https://www.cvspan.com/careers/community-volunteer",
      portalUrl: "https://engine.cvspan.com/portal",
    });
    assert.equal(mail.subject, "We got your application for Community Volunteer");
    assert.match(mail.html, /Hello Ada/);
    assert.ok(mail.html.includes('href="https://www.cvspan.com/careers/community-volunteer"'));
    assert.ok(mail.html.includes("https://engine.cvspan.com/portal/brand/email/logo-white.png"));
    assert.ok(!/password/i.test(mail.html));
    assert.ok(mail.text.includes("https://www.cvspan.com/careers/community-volunteer"));
  });

  it("escapes a role title written with markup", () => {
    const mail = applicationReceivedEmail({
      name: "Ada",
      jobTitle: "<img src=x onerror=alert(1)>",
      jobUrl: "https://www.cvspan.com/careers/x",
      portalUrl: "https://engine.cvspan.com/portal",
    });
    assert.ok(!mail.html.includes("<img src=x"));
    assert.ok(mail.html.includes("&lt;img"));
  });
});
