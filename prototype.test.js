import { test } from "node:test";
import assert from "node:assert/strict";
import { render, starter, validate } from "./prototype.js";
const flow = starter("Checkout", "Pay");
test("parses a complete flow", () =>
  assert.deepEqual(validate(JSON.stringify(flow)), flow));
test("rejects broken links", () =>
  assert.throws(() =>
    validate(JSON.stringify(flow).replace('"to":1', '"to":12')),
  ));
test("escapes markup and applies design tokens", () => {
  const html = render(
    starter("<script>alert(1)</script>", "test"),
    "--primary: #aabbcc; --radius: 9px;",
  );
  assert.ok(!html.includes("<script>alert"));
  assert.match(html, /#aabbcc/);
  assert.match(html, /9px/);
});
