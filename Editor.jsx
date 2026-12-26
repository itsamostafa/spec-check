import React, { useState } from "react";
import { validate } from "./prototype.js";
export default function Editor({ flow, save }) {
  const [draft, set] = useState(null);
  const [index, select] = useState(0);
  const [error, warn] = useState("");
  if (!draft)
    return (
      <button
        className="link"
        onClick={() => {
          select(0);
          set(structuredClone(flow));
        }}
      >
        Edit screens
      </button>
    );
  const screen = draft.screens[index];
  function change(field, value) {
    screen[field] = value;
    set({ ...draft });
    warn("");
  }
  return (
    <fieldset>
      <legend>Edit prototype</legend>
      <label>
        Screen
        <select value={index} onChange={(e) => select(Number(e.target.value))}>
          {draft.screens.map((s, i) => (
            <option key={i} value={i}>
              {i + 1}. {s.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Screen title
        <input
          dir="auto"
          value={screen.title}
          onChange={(e) => change("title", e.target.value)}
        />
      </label>
      <label>
        Screen text
        <textarea
          dir="auto"
          value={screen.body}
          onChange={(e) => change("body", e.target.value)}
        />
      </label>
      {screen.actions.map((a, i) => (
        <label key={i}>
          Button {i + 1} · goes to screen {a.to + 1}
          <input
            dir="auto"
            value={a.label}
            onChange={(e) =>
              change(
                "actions",
                screen.actions.map((v, j) =>
                  j === i ? { ...v, label: e.target.value } : v,
                ),
              )
            }
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button
          onClick={() => {
            try {
              save(validate(JSON.stringify(draft)));
              set(null);
            } catch {
              warn("Fill every title, description and button before saving.");
            }
          }}
        >
          Save screens
        </button>
        <button
          className="link"
          onClick={() => {
            set(null);
            warn("");
          }}
        >
          Cancel
        </button>
      </div>
    </fieldset>
  );
}
