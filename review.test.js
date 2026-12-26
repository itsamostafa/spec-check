import test from "node:test";
import assert from "node:assert/strict";
import { prompt, modes, sample } from "./review.js";
test("reject blank stories", () => assert.throws(() => prompt(" ", modes[0])));
test("reject invalid mode", () =>
  assert.throws(() => prompt(sample, "unknown")));
test("distinct prompts", () =>
  assert.equal(new Set(modes.map((m) => prompt(sample, m))).size, 3));
test("preserve Arabic and quotes", () =>
  assert.ok(
    prompt('طلب "جديد"', modes[0]).endsWith(JSON.stringify('طلب "جديد"')),
  ));
