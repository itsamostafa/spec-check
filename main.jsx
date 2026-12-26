import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { sample, modes } from "./review.js";

import Editor from "./Editor.jsx";
import { storage, restore, revise, canExport } from "./workspace.js";
const configured = !!import.meta.env.VITE_TENSORPASS_SITE_KEY?.trim();
function Preview({ html }) {
  const [shown, setShown] = useState(html);
  React.useEffect(() => {
    const timer = setTimeout(() => setShown(html), 160);
    return () => clearTimeout(timer);
  }, [html]);
  return (
    <iframe sandbox="allow-scripts" srcDoc={shown} title="Feature preview" />
  );
}
const examples = [
  "Given the first payment succeeded but the response timed out, when the shopper retries, then the order shows one successful payment and no second charge.",
  "How do we tell a pending payment from a failed one? This determines when it is safe to enable Retry.",
  "Two tabs retry the same order at once. Verify that both show the same final status and only one charge succeeds.",
];
import { render, starter } from "./prototype.js";
function initial() {
  try {
    const raw = localStorage.getItem(storage);
    if (raw !== null) return { items: restore(raw), raw };
  } catch {
    return { items: example(), locked: true };
  }
  return { items: example() };
}
function example() {
  const flow = starter("Payment timed out", sample);
  flow.screens[0].body =
    "Order #1842 · $42.00\nWe lost the connection. Check the payment before retrying.";
  flow.screens[0].actions = [
    { label: "Payment found", to: 1 },
    { label: "Payment failed", to: 2 },
  ];
  flow.screens[1].title = "Order confirmed";
  flow.screens[1].body = "One payment received. Your order is on its way.";
  flow.screens[2].title = "No payment received";
  flow.screens[2].body = "Retry the payment for $42.00.";
  flow.screens[2].actions = [
    { label: "Retry payment", to: 1 },
    { label: "Back", to: 0 },
  ];
  return [
    {
      name: "Payment retry",
      story: sample,
      design: "",
      flow,
      source: "Example",
    },
  ];
}
function App() {
  const [Panel, enable] = useState(null);
  const [loading, isLoading] = useState(false);
  const [failed, fail] = useState(false);
  async function loadAI() {
    isLoading(true);
    fail(false);
    try {
      const mod = await import("./AiPanel.jsx");
      enable(() => mod.default);
    } catch {
      fail(true);
    } finally {
      isLoading(false);
    }
  }
  const activate = (
    <div>
      <p>
        Enable TensorPass to connect your AI. You choose when to send a request.
      </p>
      <button disabled={loading} onClick={loadAI}>
        {loading ? "Loading…" : failed ? "Retry loading AI" : "Enable AI"}
      </button>
    </div>
  );
  const [loaded] = useState(initial);
  const [items, setItems] = useState(loaded.items);
  const [index, select] = useState(0);
  const [mode, choose] = useState("Prototype");
  const [status, setStatus] = useState(
    loaded.raw ? "Saved locally" : "Local workspace",
  );
  const nameField = React.useRef(null);
  const [wide, expand] = useState(false);
  const [warning, warn] = useState("");
  const f = items[index];
  const story = f.story;
  const pending = React.useRef(null);
  const timer = React.useRef(null);
  const snapshot = React.useRef(loaded.raw ?? null);
  function flush() {
    clearTimeout(timer.current);
    if (!pending.current) return;
    try {
      if (localStorage.getItem(storage) !== snapshot.current) {
        warn(
          "Saved data changed elsewhere. Saving paused. Copy your changes before reloading.",
        );
        return;
      }
      const serialized = JSON.stringify(pending.current);
      localStorage.setItem(storage, serialized);
      snapshot.current = serialized;
      pending.current = null;
      warn("");
      setStatus("Saved locally");
    } catch {
      warn("Storage unavailable. Download your HTML before closing.");
    }
  }
  React.useEffect(() => {
    const hide = () => {
      if (document.hidden) flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hide);
      flush();
    };
  }, []);
  function persist(next) {
    setItems(next);
    if (loaded.locked) return;
    pending.current = next;
    setStatus("Saving…");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 250);
  }
  function update(change) {
    persist(
      items.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  }
  function change(data) {
    update(revise(f, data));
  }
  const flow = React.useMemo(
    () =>
      f.flow ||
      starter(f.name || "Feature", story || "Enter a user story to begin."),
    [f.flow, f.name, story],
  );
  const html = React.useMemo(() => render(flow, f.design), [flow, f.design]);
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download =
      (f.name.replace(/[^\p{L}\p{N}-]+/gu, "-") || "feature") + ".html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <header>
        <div className="bar">
          <strong>
            <b>✓</b>SpecCheck
          </strong>
          <span className="powered">TensorPass AI Connect</span>
          <small role="status">
            {loaded.locked || warning ? "Not saved" : status}
          </small>
        </div>
      </header>
      <main>
        <div className="heading">
          <h1>Feature workspace</h1>
          <button
            className="jump link"
            onClick={() => {
              choose("Prototype");
              const output = document.getElementById("output");
              output.focus({ preventScroll: true });
              output.scrollIntoView();
            }}
          >
            Preview ↓
          </button>
          <div className="row">
            <select
              aria-label="Feature"
              value={index}
              onChange={(e) => (select(Number(e.target.value)), expand(false))}
            >
              {items.map((x, i) => (
                <option key={i} value={i}>
                  {i + 1}. {x.name || "Untitled"}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                persist([
                  ...items,
                  {
                    name: "Feature " + (items.length + 1),
                    story: "",
                    design: f.design,
                  },
                ]);
                expand(false);
                select(items.length);
                requestAnimationFrame(() => nameField.current?.select());
                choose("Prototype");
              }}
            >
              + Feature
            </button>
          </div>
        </div>
        {loaded.locked && (
          <p role="alert">
            Saved workspace unavailable. This session is temporary. Your
            previous data has not been overwritten.
          </p>
        )}
        {warning && <p role="alert">{warning}</p>}
        <article className={wide ? "wide" : ""}>
          <section className="brief">
            <h2>Feature details</h2>
            <label>
              Feature name
              <input
                ref={nameField}
                dir="auto"
                maxLength={90}
                value={f.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              User story
              <textarea
                dir="auto"
                placeholder="As a … I want … so that …"
                maxLength={3000}
                value={story}
                onChange={(e) => change({ story: e.target.value })}
              />
            </label>
            <label>
              Design system <small>Optional</small>
              <textarea
                className="design"
                dir="auto"
                placeholder="Paste style guidelines or CSS tokens…"
                maxLength={5000}
                value={f.design}
                onChange={(e) => update({ design: e.target.value })}
              />
            </label>
            <small>
              Copied to new features. Try <code>--primary: #3344aa;</code>
            </small>
          </section>
          <section className="output" id="output" tabIndex={-1}>
            <nav aria-label="Output type">
              {["Prototype", ...modes].map((m) => (
                <button
                  key={m}
                  className="option"
                  aria-pressed={m === mode}
                  onClick={() => {
                    choose(m);
                    expand(false);
                  }}
                >
                  {m}
                </button>
              ))}
            </nav>
            <div className="pane" key={mode}>
              {mode === "Prototype" ? (
                <>
                  <div className="toolbar">
                    <div>
                      <h2>Interactive preview</h2>
                      <small>
                        {f.source || "Starter template"} · {flow.screens.length}{" "}
                        screens
                      </small>
                    </div>
                    <button
                      className="download"
                      disabled={!canExport(f)}
                      onClick={download}
                    >
                      Download HTML
                    </button>
                  </div>
                  {f.stale && (
                    <p role="alert">
                      Previous version. Generate a new flow or use the starter
                      for the updated story before exporting.
                    </p>
                  )}
                  <Preview key={index} html={html} />
                  <div className="row">
                    {!f.stale && canExport(f) && (
                      <Editor
                        key={JSON.stringify([index, flow, story])}
                        flow={flow}
                        save={(flow) =>
                          update({
                            flow,
                            source: "Edited prototype",
                            stale: false,
                          })
                        }
                      />
                    )}
                    <button
                      className="link expand"
                      aria-pressed={wide}
                      onClick={() => expand(!wide)}
                    >
                      {wide ? "Show details" : "Expand preview"}
                    </button>
                    {f.flow && (
                      <button
                        className="link"
                        onClick={() =>
                          window.confirm(
                            "Replace the current preview with the starter?",
                          ) &&
                          update({ flow: null, source: null, stale: false })
                        }
                      >
                        Use starter
                      </button>
                    )}
                  </div>
                  {configured ? (
                    !Panel ? (
                      activate
                    ) : (
                      <Panel
                        task="generate"
                        key={JSON.stringify([index, f.name, story, f.design])}
                        feature={f}
                        save={update}
                      />
                    )
                  ) : (
                    <p>
                      Local mode · Customize the flow manually or configure
                      TensorPass for AI generation.
                    </p>
                  )}
                </>
              ) : (
                <>
                  {f.reviews?.[mode] ? (
                    <>
                      <div className="answer" dir="auto">
                        {f.reviews[mode]}
                      </div>
                      <button
                        className="link"
                        onClick={() =>
                          update({
                            reviews: { ...f.reviews, [mode]: undefined },
                          })
                        }
                      >
                        Clear saved review
                      </button>
                    </>
                  ) : configured ? (
                    !Panel ? (
                      activate
                    ) : (
                      <Panel
                        task="review"
                        save={(answer) =>
                          update({ reviews: { ...f.reviews, [mode]: answer } })
                        }
                        key={JSON.stringify([index, story, mode])}
                        story={story}
                        mode={mode}
                      />
                    )
                  ) : (
                    <p>
                      Local mode · AI reviews need a TensorPass site key. See
                      the README for setup.
                    </p>
                  )}
                  {!f.reviews?.[mode] && story === sample && (
                    <aside>
                      <small>Written example · Payment retry</small>
                      <p>{examples[modes.indexOf(mode)]}</p>
                    </aside>
                  )}
                </>
              )}
            </div>
          </section>
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
