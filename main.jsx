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

const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY?.trim();
const client = siteKey ? new AiConnect({ siteKey }) : null;
const examples = [
  "Given the first payment succeeded but the response timed out, when the shopper retries, then the order shows one successful payment and no second charge.",
  "How do we tell a pending payment from a failed one? This determines when it is safe to enable Retry.",
  "Two tabs retry the same order at once. Verify that both show the same final status and only one charge succeeds.",
];
function Review({ story, mode }) {
  const { turns, send, stop, busy, answering, error, reset } = useAiChat({
    system,
  });
  const turn = turns.at(-1);
  return (
    <>
      {busy ? (
        <button onClick={stop}>Stop review</button>
      ) : !answering ? (
        <ConnectButton />
      ) : turn ? (
        <button onClick={reset}>Clear review</button>
      ) : (
        <button
          disabled={!story.trim()}
          onClick={() => send(prompt(story, mode))}
        >
          Review story →
        </button>
      )}
      <div role="status" dir="auto">
        {error ||
          (turn?.blocked
            ? "Review blocked. Revise the story."
            : turn?.answer ||
              (busy ? "Reviewing…" : turn?.stopped ? "Review stopped." : ""))}
      </div>
    </>
  );
}
import { instruction, render, starter, validate } from "./prototype.js";
const storage = "speccheck.features.v1";
function initial() {
  try {
    const data = JSON.parse(localStorage.getItem(storage));
    if (data?.length) return data;
  } catch {}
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
  const { turns, send, busy, stop, answering, error, reset } = useAiChat({
    system: instruction,
  });
  const turn = turns.at(-1);
  const [problem, setProblem] = useState("");
  const done = React.useRef(null);
  React.useEffect(() => {
    if (!turn || busy || done.current === turn || error) return;
    if (turn.failed || turn.stopped || turn.blocked || !turn.answer) {
      setProblem("No complete prototype received. Please retry.");
      return;
    }
    try {
      const flow = validate(turn.answer);
      done.current = turn;
      save({ flow, source: "AI prototype" });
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
          disabled={!feature.story.trim()}
          onClick={() =>
            send(
              JSON.stringify({
                feature: feature.name,
                story: feature.story,
                design: feature.design,
              }),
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
  const [items, setItems] = useState(initial);
  const [index, select] = useState(0);
  const [mode, choose] = useState("Prototype");
  const [warning, warn] = useState("");
  const f = items[index];
  const story = f.story;
  function persist(next) {
    setItems(next);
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
    update({ ...data, stale: !!f.flow });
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
          Review a story or try its interactive flow. Features are saved in this
          browser.
        </p>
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
                    Story or name changed. The preview still shows your previous
                    flow.
                  </p>
                )}
                <iframe
                  sandbox="allow-scripts"
                  srcDoc={html}
                  title="Feature preview"
                />
                <div className="row">
                  <button disabled={!story.trim()} onClick={download}>
                    Download HTML
                  </button>
                  {f.flow && (
                    <button
                      className="link"
                      onClick={() =>
                        update({ flow: null, source: null, stale: false })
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
                    Set VITE_TENSORPASS_SITE_KEY to generate custom flows with
                    AI Connect. The starter simulates success and error states
                    locally.
                  </p>
                )}
              </>
            ) : (
              <>
                {client ? (
                  <Review
                    key={JSON.stringify([index, story, mode])}
                    story={story}
                    mode={mode}
                  />
                ) : (
                  <p>Set VITE_TENSORPASS_SITE_KEY to enable live reviews.</p>
                )}
                {story === sample && (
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
