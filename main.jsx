import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { AiConnect } from "@tensorpass/aiconnect";
import {
  AiConnectProvider,
  ConnectButton,
  useAiChat,
} from "@tensorpass/aiconnect-react";
import "@tensorpass/aiconnect-react/styles.css";
import "./style.css";
import { sample, modes, system, prompt } from "./review.js";

import Editor from "./Editor.jsx";
import { storage, restore, revise, canExport, completed } from "./workspace.js";
// The SDK keys saved turns by system text, independent of React component keys.
function useIsolatedChat(instructions) {
  const [session] = useState(() =>
    crypto.getRandomValues(new Uint32Array(4)).join("-"),
  );
  return useAiChat({
    system: instructions + "\nSession reference: " + session,
  });
}
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY?.trim();
const client = siteKey ? new AiConnect({ siteKey }) : null;
const examples = [
  "Given the first payment succeeded but the response timed out, when the shopper retries, then the order shows one successful payment and no second charge.",
  "How do we tell a pending payment from a failed one? This determines when it is safe to enable Retry.",
  "Two tabs retry the same order at once. Verify that both show the same final status and only one charge succeeds.",
];
function Review({ story, mode, save }) {
  const { turns, send, stop, busy, answering, error, reset } =
    useIsolatedChat(system);
  const turn = turns.at(-1);
  const [question, ask] = useState("");
  React.useEffect(() => {
    if (completed(turn, busy, error, question)) {
      save(turn.answer);
      ask("");
    }
  }, [turn, busy, error, question]);
  if (busy)
    return (
      <>
        <button onClick={stop}>Stop review</button>
        <p dir="auto">{turn?.answer || "Reviewing…"}</p>
      </>
    );
  if (turn || error)
    return (
      <>
        <p role="alert">{error || "Review interrupted. Please retry."}</p>
        <button
          onClick={() => {
            ask("");
            reset();
          }}
        >
          Reset review
        </button>
      </>
    );
  return answering ? (
    <>
      <p>
        Only the story goes to your AI provider. Omit sensitive information.
      </p>
      <button
        disabled={!story.trim()}
        onClick={() => {
          const q = prompt(story, mode);
          ask(q);
          send(q);
        }}
      >
        Review story →
      </button>
    </>
  ) : (
    <ConnectButton />
  );
}
import { instruction, render, starter, validate } from "./prototype.js";
function initial() {
  try {
    const raw = localStorage.getItem(storage);
    if (raw) return { items: restore(raw) };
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
function Generate({ feature, save }) {
  const { turns, send, busy, stop, answering, error, reset } =
    useIsolatedChat(instruction);
  const pending = React.useRef(null);
  const turn = turns.at(-1);
  const [problem, setProblem] = useState("");
  const done = React.useRef(null);
  React.useEffect(() => {
    if (!pending.current || !turn || busy || done.current === turn || error)
      return;
    if (!completed(turn, busy, error, pending.current)) {
      setProblem("No complete prototype received. Please retry.");
      return;
    }
    try {
      const flow = validate(turn.answer);
      done.current = turn;
      pending.current = null;
      save({ flow, source: "AI prototype", stale: false });
      reset();
      setProblem("");
    } catch {
      setProblem("Incomplete flow. Retry to keep all screens connected.");
    }
  }, [turn, busy, error]);
  if (busy) return <button onClick={stop}>Stop generation</button>;
  return (
    <div>
      <small>
        Generation shares this feature and its design notes with your AI
        provider.
      </small>
      <div role="status">{error || problem}</div>
      {turn || error ? (
        <button
          onClick={() => {
            reset();
            setProblem("");
          }}
        >
          Reset generator
        </button>
      ) : answering ? (
        <button
          disabled={!feature.story.trim() || !feature.name.trim()}
          onClick={() =>
            send(
              (pending.current = JSON.stringify({
                feature: feature.name,
                story: feature.story,
                design: feature.design,
              })),
            )
          }
        >
          Generate prototype
        </button>
      ) : (
        <ConnectButton />
      )}
    </div>
  );
}
function App() {
  const [loaded] = useState(initial);
  const [items, setItems] = useState(loaded.items);
  const [index, select] = useState(0);
  const [mode, choose] = useState("Prototype");
  const [warning, warn] = useState("");
  const f = items[index];
  const story = f.story;
  function persist(next) {
    setItems(next);
    if (loaded.locked) return;
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      warn("");
    } catch {
      warn("Storage unavailable. Download your HTML before closing.");
    }
  }
  function update(change) {
    persist(
      items.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  }
  function change(data) {
    update(revise(f, data));
  }
  const flow =
    f.flow ||
    starter(f.name || "Feature", story || "Enter a user story to begin.");
  const html = render(flow, f.design);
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
        <strong>
          <b>✓</b> SpecCheck
        </strong>
        <small>Powered by TensorPass AI Connect</small>
      </header>
      <main>
        <h1>Feature workspace</h1>
        <p>
          Write a story, edit the screens and export a working HTML demo. Saved
          in this browser.
        </p>
        {loaded.locked && (
          <p role="alert">
            Saved workspace unavailable. This session is temporary. Your
            previous data has not been overwritten.
          </p>
        )}
        {warning && <p role="alert">{warning}</p>}
        <div className="row">
          <select
            aria-label="Feature"
            value={index}
            onChange={(e) => select(Number(e.target.value))}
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
              select(items.length);
              choose("Prototype");
            }}
          >
            + Feature
          </button>
        </div>
        <article>
          <section>
            <label>
              Feature name
              <input
                maxLength={90}
                value={f.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              User story
              <textarea
                dir="auto"
                maxLength={3000}
                value={story}
                onChange={(e) => change({ story: e.target.value })}
              />
            </label>
            <label>
              Design system · optional
              <textarea
                className="design"
                dir="auto"
                placeholder="Paste design notes or CSS tokens"
                maxLength={5000}
                value={f.design}
                onChange={(e) => update({ design: e.target.value })}
              />
            </label>
            <small>
              New features inherit these notes. Try --primary: #3344aa;
              --radius: 8px;
            </small>
            <h2>Output</h2>
            {["Prototype", ...modes].map((m) => (
              <button
                key={m}
                className="option"
                aria-pressed={m === mode}
                onClick={() => choose(m)}
              >
                {m}
                <span>{m === mode ? "●" : "○"}</span>
              </button>
            ))}
          </section>
          <section>
            <h2>{mode}</h2>
            {mode === "Prototype" ? (
              <>
                <p>
                  {f.source || "Starter template"} · {flow.screens.length}{" "}
                  screens
                </p>
                {f.stale && (
                  <p role="alert">
                    Previous version. Generate a new flow or use the starter for
                    the updated story before exporting.
                  </p>
                )}
                {!f.stale && canExport(f) && (
                  <Editor
                    key={JSON.stringify([index, flow, story])}
                    flow={flow}
                    save={(flow) =>
                      update({ flow, source: "Edited prototype", stale: false })
                    }
                  />
                )}
                <iframe
                  sandbox="allow-scripts"
                  srcDoc={html}
                  title="Feature preview"
                />
                <div className="row">
                  <button disabled={!canExport(f)} onClick={download}>
                    Download HTML
                  </button>
                  {f.flow && (
                    <button
                      className="link"
                      onClick={() =>
                        window.confirm(
                          "Replace the current preview with the starter?",
                        ) && update({ flow: null, source: null, stale: false })
                      }
                    >
                      Use starter
                    </button>
                  )}
                </div>
                {client ? (
                  <Generate
                    key={JSON.stringify([index, f.name, story, f.design])}
                    feature={f}
                    save={update}
                  />
                ) : (
                  <p>
                    Local mode · Edit screen text and buttons here. For AI
                    generation, follow the TensorPass setup in the README.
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
                        update({ reviews: { ...f.reviews, [mode]: undefined } })
                      }
                    >
                      Clear saved review
                    </button>
                  </>
                ) : client ? (
                  <Review
                    save={(answer) =>
                      update({ reviews: { ...f.reviews, [mode]: answer } })
                    }
                    key={JSON.stringify([index, story, mode])}
                    story={story}
                    mode={mode}
                  />
                ) : (
                  <p>
                    Local mode · AI reviews need a TensorPass site key. See the
                    README for setup.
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
          </section>
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  client ? (
    <AiConnectProvider client={client} locale="en">
      <App />
    </AiConnectProvider>
  ) : (
    <App />
  ),
);
