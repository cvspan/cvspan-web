import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanConvertedHtml, resumeKind, viewerPage } from "./resume-view";

test("each CV type is told apart by its content type", () => {
  assert.equal(resumeKind("application/pdf"), "pdf");
  assert.equal(resumeKind("application/msword"), "doc");
  assert.equal(
    resumeKind("application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    "docx",
  );
  assert.equal(resumeKind("text/html"), null);
});

test("converted text keeps its structure and loses anything that could run", () => {
  const html = cleanConvertedHtml(
    '<h1>Ada</h1><p onclick="x()">Hi <strong>there</strong></p><script>alert(1)</script><img src="data:image/png;base64,AA"><a href="javascript:alert(1)">bad</a><a href="https://example.com">ok</a>',
  );
  assert.match(html, /<h1>Ada<\/h1>/);
  assert.match(html, /<strong>there<\/strong>/);
  assert.doesNotMatch(html, /script|onclick|<img|javascript:/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test("the viewer page escapes the file name and offers the download", () => {
  const page = viewerPage({ filename: 'a"><script>x</script>.docx', downloadHref: "/portal/api/x", notice: "n" });
  assert.doesNotMatch(page, /<script>x/);
  assert.match(page, /href="\/portal\/api\/x"/);
});
