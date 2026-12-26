import { test } from "node:test";
import assert from "node:assert/strict";
import { restore, revise, canExport, completed } from "./workspace.js";
import { starter } from "./prototype.js";
const item = {
  name: "Payment",
  story: "Retry",
  design: "",
  flow: starter("Payment", "Retry"),
  reviews: { "Open questions": "When?" },
};
test("restore preserves valid reviews and prototypes", () => {
  const [f] = restore(JSON.stringify([item]));
  assert.deepEqual(f.flow, item.flow);
  assert.deepEqual(f.reviews, item.reviews);
});
test("reject malformed saved data before rendering", () => {
  for (const x of [
    "{",
    '"hello"',
    "[null]",
    JSON.stringify([{ ...item, flow: {} }]),
  ])
    assert.throws(() => restore(x));
});
test("disable stale exports and drop old reviews", () => {
  const f = revise(item, { story: "Cancel" });
  assert.equal(canExport(f), false);
  assert.deepEqual(f.reviews, {});
  assert.ok(canExport(item));
});
test("name changes preserve story-only reviews", () =>
  assert.deepEqual(revise(item, { name: "Checkout" }).reviews, item.reviews));
test("ignore restored, unfinished and failed answers", () => {
  const t = { answer: "hi", question: "Q" };
  assert.ok(completed(t, false, null, "Q"));
  assert.ok(!completed(t, true, null, "Q"));
  assert.ok(!completed(t, false, null, "other"));
  for (const k of ["failed", "blocked", "stopped"])
    assert.ok(!completed({ ...t, [k]: true }, false, null, "Q"));
});
test("blank features cannot be exported", () =>
  assert.ok(!canExport({ ...item, story: "  " })));
