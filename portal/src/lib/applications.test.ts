import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applicantNeighbours,
  applyRate,
  fileSize,
  filterApplications,
  readFilter,
  resumeLabel,
  splitApplicationNotes,
} from "./applications";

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


const sample = [
  { id: "a", stage: "applied", openedAt: null },
  { id: "b", stage: "screening", openedAt: new Date() },
  { id: "c", stage: "applied", openedAt: new Date() },
];

it("the list filter is read from the address, falling back to everyone", () => {
  assert.equal(readFilter(undefined), "all");
  assert.equal(readFilter("unread"), "unread");
  assert.equal(readFilter("screening"), "screening");
  assert.equal(readFilter("<script>"), "all");
});

it("filters pick the unread applications or one stage", () => {
  assert.deepEqual(filterApplications(sample, "all").map((item) => item.id), ["a", "b", "c"]);
  assert.deepEqual(filterApplications(sample, "unread").map((item) => item.id), ["a"]);
  assert.deepEqual(filterApplications(sample, "applied").map((item) => item.id), ["a", "c"]);
});

it("previous and next follow the list order", () => {
  assert.deepEqual(applicantNeighbours(sample, "b"), { index: 1, previous: sample[0], next: sample[2] });
  assert.equal(applicantNeighbours(sample, "a").previous, null);
  assert.equal(applicantNeighbours(sample, "c").next, null);
  assert.equal(applicantNeighbours(sample, "z").index, -1);
});

it("CV labels and the apply rate", () => {
  assert.equal(resumeLabel("application/pdf"), "PDF");
  assert.equal(resumeLabel("application/msword"), "DOC");
  assert.equal(resumeLabel(null), null);
  assert.equal(applyRate(0, 3), null);
  assert.equal(applyRate(278, 28), "10%");
  assert.equal(applyRate(2, 5), "100%");
});
