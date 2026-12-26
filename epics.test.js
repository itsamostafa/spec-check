import test from "node:test";
import assert from "node:assert/strict";
import { restoreWorkspace } from "./epics.js";
import { repoURL, designName, readDesign } from "./design.js";
const item = {
  name: "Example",
  story: "Story",
  design: "--primary: #3344aa;",
  designFile: "tokens.css",
};
test("migrate legacy workspace", () => {
  const a = restoreWorkspace(JSON.stringify([item]));
  assert.equal(a.items[0].epicId, "general");
  assert.equal(a.items[0].designFile, "tokens.css");
});
test("preserve epic grouping and empty epics", () => {
  const epics = [
    { id: "1", name: "Payments", description: "Pay" },
    { id: "2", name: "Search", description: "Find" },
  ];
  const a = restoreWorkspace(
    JSON.stringify({ epics, items: [{ ...item, epicId: "2" }] }),
  );
  assert.deepEqual(a.epics, epics);
  assert.equal(a.items[0].epicId, "2");
});
test("reject duplicate epic ids", () =>
  assert.throws(() =>
    restoreWorkspace(
      JSON.stringify({
        epics: [
          { id: "1", name: "A", description: "" },
          { id: "1", name: "B", description: "" },
        ],
        items: [],
      }),
    ),
  ));
test("github file API cannot be redirected by repo or path", () => {
  assert.throws(() => repoURL("https://evil.example/file"));
  assert.throws(() => repoURL("foo/bar", "../x"));
  assert.equal(
    repoURL("foo/bar", "design/tokens.css", "feat/test"),
    "https://api.github.com/repos/foo/bar/contents/design/tokens.css?ref=feat%2Ftest",
  );
});
test("validate uploads", async () => {
  assert.equal(designName("x.html"), false);
  await assert.rejects(readDesign(new File(["a".repeat(50001)], "x.css")));
  assert.equal(await readDesign(new File(["abc"], "x.md")), "abc");
});
