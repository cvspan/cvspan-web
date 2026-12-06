import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fileSize, splitApplicationNotes } from "./applications";

describe("splitApplicationNotes", () => {
  it("separates the portfolio link the website form adds from the message", () => {
    const result = splitApplicationNotes("Hello team.\n\nI would love to join.\n\nPortfolio: https://ada.example.com/work");
    assert.equal(result.message, "Hello team.\n\nI would love to join.");
    assert.equal(result.portfolio, "https://ada.example.com/work");
  });

  it("handles a portfolio with no message, and a message with no portfolio", () => {
    assert.deepEqual(splitApplicationNotes("Portfolio: https://x.example"), { message: "", portfolio: "https://x.example" });
    assert.deepEqual(splitApplicationNotes("Just a message"), { message: "Just a message", portfolio: null });
    assert.deepEqual(splitApplicationNotes(null), { message: "", portfolio: null });
  });

  it("does not treat a non-web link as a portfolio", () => {
    const result = splitApplicationNotes("Portfolio: javascript:alert(1)");
    assert.equal(result.portfolio, null);
    assert.equal(result.message, "Portfolio: javascript:alert(1)");
  });
});

describe("fileSize", () => {
  it("reads in bytes, KB and MB", () => {
    assert.equal(fileSize(45), "45 B");
    assert.equal(fileSize(2048), "2 KB");
    assert.equal(fileSize(1.5 * 1024 * 1024), "1.5 MB");
  });
});
