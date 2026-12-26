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
import { createHash } from "node:crypto";
test("only the exact navigation script is authorized in a standalone export", () => {
  const html = render(flow);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const hash = createHash("sha256").update(scripts[0][1]).digest("base64");
  assert.ok(html.includes("script-src 'sha256-" + hash + "';"));
  assert.ok(html.includes("connect-src 'none'"));
});
test("discard extra model output at every level", () => {
  const data = structuredClone(flow);
  data.extra = "extra";
  data.screens[0].extra = "extra";
  data.screens[0].actions[0].extra = "extra";
  assert.deepEqual(validate(JSON.stringify(data)), flow);
});
test("bound model response before parsing", () =>
  assert.throws(() => validate(" ".repeat(256001)), /too large/));
