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
import { Rich, examples } from "./rich.jsx";
import ReviewEditor from "./ReviewEditor.jsx";
import DesignPicker from "./DesignPicker.jsx";
import { defaultEpic, restoreWorkspace } from "./epics.js";
import { render, starter } from "./prototype.js";
function initial() {
  try {
    const raw = localStorage.getItem(storage);
    if (raw !== null) return { ...restoreWorkspace(raw), raw };
  } catch {
    return { items: example(), epics: [defaultEpic], locked: true };
  }
  return { items: example(), epics: [defaultEpic] };
}
function example() {
  const flow = starter("Payment timed out", sample);
  flow.screens[0].body =
    "Order #1842 · $42.00\nWe lost the connection. Check the payment before retrying.";
  flow.screens[0].actions = [
    { label: "Payment found", to: 1 },
    { label: "Payment failed", to: 2 },
    { label: "Still pending", to: 3 },
  ];
  flow.screens.push({
    title: "Payment still pending",
    body: "We have not confirmed the outcome. Do not retry yet. Check the status again to avoid a second charge.",
    fields: [],
    actions: [{ label: "Check status again", to: 0 }],
  });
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
      epicId: "general",
      story: sample,
      design: "",
      flow,
      source: "Example",
    },
  ];
}
function ReviewPane({ feature, mode, Panel, activate, save }) {
  const [editing, edit] = useState(false);
  const saved = feature.reviews?.[mode];
  const exampleText = feature.story === sample ? examples[modes.indexOf(mode)] : "";
  return <>
    <div className="toolbar review-heading">
      <h2>{mode}</h2>
      <button className="link" onClick={() => edit(true)} aria-label={"Edit " + mode.toLowerCase()}>Edit</button>
    </div>
    {saved ? (
      <>
        <div className="answer" dir="auto"><Rich text={saved} /></div>
        <button className="link review-clear" onClick={() => {
          if (window.confirm("Clear this saved review? You can generate or write a new one.")) save(undefined);
        }}>Clear saved review</button>
      </>
    ) : (
      <>
        {!editing && (configured ? (!Panel ? activate : (
          <Panel task="review" save={save} story={feature.story} mode={mode} />
        )) : <p>Local mode · AI reviews need a TensorPass site key. See the README for setup.</p>)}
        {exampleText && <aside><small>Example review · Payment retry</small><Rich text={exampleText}/></aside>}
      </>
    )}
    {editing && <ReviewEditor mode={mode} initial={saved ?? exampleText}
      cancel={() => edit(false)} save={text => { save(text); edit(false); }}/>}
  </>;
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
        Connect your AI through TensorPass when you are ready to generate. Your story stays in this browser until you send a request.
      </p>
      <button disabled={loading} onClick={loadAI}>
        {loading ? "Loading…" : failed ? "Retry loading AI" : "Enable AI"}
      </button>
    </div>
  );
  const [loaded] = useState(initial);
  const [items, setItems] = useState(loaded.items);
  const [epics, setEpics] = useState(loaded.epics);
  const [epicId, setEpicId] = useState(loaded.epics[0].id);
  const [index, select] = useState(
    loaded.items.findIndex((f) => f.epicId === loaded.epics[0].id),
  );
  const epic = epics.find((e) => e.id === epicId) || epics[0];
  const [creating, setCreating] = useState(false);
  const [epicName, setEpicName] = useState("");
  const [epicDesc, setEpicDesc] = useState("");

  const [mode, choose] = useState("Prototype");
  const [status, setStatus] = useState(
    loaded.raw ? "Saved locally" : "Local workspace",
  );
  const nameField = React.useRef(null);
  const [wide, expand] = useState(false);
  const [warning, warn] = useState("");
  const hasFeature = index >= 0 && items[index]?.epicId === epic.id;
  const f = hasFeature ? items[index] : { name: "", story: "", design: "" };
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
  function persist(next, nextEpics = epics) {
    setItems(next);
    setEpics(nextEpics);
    if (loaded.locked) return;
    pending.current = { items: next, epics: nextEpics };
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
          <div className="workspace-heading">
            <h1>Feature workspace</h1>
            <p>Turn a user story into a testable spec and a clickable prototype.</p>
          </div>
          <button
            className="jump link"
            disabled={!hasFeature}
            onClick={() => {
              choose("Prototype");
              const output = document.getElementById("output");
              if (!output) return;
              output.focus({ preventScroll: true });
              output.scrollIntoView();
            }}
          >
            Preview ↓
          </button>
          <div className="row">
            <select
              aria-label="Feature"
              value={hasFeature ? index : ""}
              onChange={(e) => (select(Number(e.target.value)), expand(false))}
            >
              {!hasFeature && (
                <option value="" disabled>
                  No features yet
                </option>
              )}
              {items.map((x, i) =>
                x.epicId === epic.id ? (
                  <option key={i} value={i}>
                    {i + 1}. {x.name || "Untitled"}
                  </option>
                ) : null,
              )}
            </select>
            <button
              onClick={() => {
                persist([
                  ...items,
                  {
                    name: "Feature " + (items.length + 1),
                    epicId: epic.id,
                    story: "",
                    design: f.design,
                    designFile: f.designFile,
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
        {hasFeature && story === sample && <div className="demo-guide">
          <div><strong>Try the payment-retry example</strong>
          <p>Explore the clickable flow, then generate or edit the review. The goal is to resolve uncertainty before implementation.</p></div>
          <button className="link" onClick={() => { choose("Prototype"); document.getElementById("output")?.scrollIntoView({block:"nearest"}); }}>Try prototype</button>
        </div>}
        <section className="epicbar">
          <div className="row epic-controls">
            <label>
              Epic
              <select
                aria-label="Epic"
                value={epic.id}
                onChange={(e) => {
                  const id = e.target.value;
                  setEpicId(id);
                  select(items.findIndex((x) => x.epicId === id));
                  expand(false);
                }}
              >
                {epics.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name || "Untitled epic"}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="link"
              onClick={() => {
                setEpicName("");
                setEpicDesc("");
                setCreating(true);
              }}
            >
              + Epic
            </button>
          </div>
          <details>
            <summary>
              Edit epic details ·{" "}
              {items.filter((x) => x.epicId === epic.id).length} features
            </summary>
            <label>
              Epic name <span className="required">*</span>
              <input
                required
                maxLength={90}
                value={epic.name}
                onChange={(e) =>
                  persist(
                    items,
                    epics.map((x) =>
                      x.id === epic.id ? { ...x, name: e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={3000}
                value={epic.description}
                onChange={(e) =>
                  persist(
                    items,
                    epics.map((x) =>
                      x.id === epic.id
                        ? { ...x, description: e.target.value }
                        : x,
                    ),
                  )
                }
              />
            </label>
          </details>
          {epic.description && <p dir="auto">{epic.description}</p>}
          {creating && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!epicName.trim()) return;
                const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
                persist(items, [
                  ...epics,
                  { id, name: epicName.trim(), description: epicDesc },
                ]);
                setEpicId(id);
                select(-1);
                setCreating(false);
                expand(false);
              }}
            >
              <label>
                Epic name <span className="required">*</span>
                <input
                  autoFocus
                  required
                  maxLength={90}
                  value={epicName}
                  onChange={(e) => setEpicName(e.target.value)}
                />
              </label>
              <label>
                Description
                <textarea
                  maxLength={3000}
                  value={epicDesc}
                  onChange={(e) => setEpicDesc(e.target.value)}
                />
              </label>
              <div className="row">
                <button disabled={!epicName.trim()} type="submit">
                  Create epic
                </button>
                <button
                  className="link"
                  type="button"
                  onClick={() => setCreating(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
        {!hasFeature ? (
          <section className="empty">
            <h2>No features in this epic</h2>
            <p>Use + Feature to add the first story.</p>
          </section>
        ) : (
          <article className={wide ? "wide" : ""}>
            <section className="brief">
              <h2>Feature details</h2>
              <label>
                Move to epic
                <select
                  aria-label="Move feature to epic"
                  value={epic.id}
                  onChange={(e) => {
                    const id = e.target.value;
                    update({ epicId: id });
                    setEpicId(id);
                  }}
                >
                  {epics.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name || "Untitled epic"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Feature name <span className="required">*</span>
                <input
                  required
                  ref={nameField}
                  dir="auto"
                  maxLength={90}
                  value={f.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <label>
                User story <span className="required">*</span>
                <textarea
                  required
                  dir="auto"
                  placeholder="As a … I want … so that …"
                  maxLength={3000}
                  value={story}
                  onChange={(e) => change({ story: e.target.value })}
                />
              </label>
              <DesignPicker key={index} feature={f} change={update} />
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
                          {f.source || "Starter template"} ·{" "}
                          {flow.screens.length} screens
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
                        The preview and editor work without AI. Configure TensorPass to generate a feature-specific flow.
                      </p>
                    )}
                  </>
                ) : (
                  <ReviewPane key={JSON.stringify([index, story, mode])}
                    feature={f} mode={mode} Panel={Panel} activate={activate}
                    save={answer => update({ reviews: { ...f.reviews, [mode]: answer } })}
                  />
                )}
              </div>
            </section>
          </article>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
