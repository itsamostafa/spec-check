import React, { useState } from "react";
import { Rich } from "./rich.jsx";
import { system, prompt } from "./review.js";
import { instruction, validate } from "./prototype.js";
import { completed } from "./workspace.js";
import { AiConnect } from "@tensorpass/aiconnect";
import {
  AiConnectProvider,
  ConnectButton,
  useAiChat,
} from "@tensorpass/aiconnect-react";
import "@tensorpass/aiconnect-react/styles.css";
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
        <Rich text={turn?.answer || "Reviewing…"} />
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
        Send only this story to your AI provider. Review the draft and resolve assumptions before handing it off.
      </p>
      <button
        disabled={!story.trim()}
        onClick={() => {
          const q = prompt(story, mode);
          ask(q);
          send(q);
        }}
      >
        Generate {mode.toLowerCase()}
      </button>
    </>
  ) : (
    <ConnectButton />
  );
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
  if (busy) return <div className="ai-progress"><p role="status">Generating a clickable flow. Your current preview stays available.</p><button onClick={stop}>Stop generation</button></div>;
  return (
    <div>
      <small>
        Generate a draft from this story and its design guidance. Inspect the simulated flow before using it.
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

export default function AiPanel({ task, ...props }) {
  return (
    <AiConnectProvider client={client} locale="en">
      {task === "generate" ? <Generate {...props} /> : <Review {...props} />}
    </AiConnectProvider>
  );
}
