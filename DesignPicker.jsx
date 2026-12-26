import React, { useState, useRef } from "react";
import { readDesign, githubFiles, githubDesign } from "./design.js";
export default function DesignPicker({ feature, change }) {
  const [browse, setBrowse] = useState(false),
    [repo, setRepo] = useState(""),
    [ref, setRef] = useState(""),
    [path, setPath] = useState(""),
    [files, setFiles] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const call = useRef(0);
  const latest = useRef(change);
  latest.current = change;
  React.useEffect(
    () => () => {
      call.current++;
    },
    [],
  );
  async function run(fn) {
    const token = ++call.current;
    setBusy(true);
    setError("");
    try {
      const result = await fn();
      if (token === call.current) return result;
    } catch (e) {
      if (token === call.current) setError(e.message);
    } finally {
      if (token === call.current) setBusy(false);
    }
  }
  async function open(dir) {
    const list = await run(() => githubFiles(repo.trim(), dir, ref.trim()));
    if (list) {
      setPath(dir);
      setFiles(list);
    }
  }
  return (
    <div className="design-picker">
      <div className="row">
        <label className="upload link">
          Upload file
          <input
            type="file"
            accept=".css,.scss,.json,.md,.markdown,.txt,.yaml,.yml,.tokens"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              const content = await run(() => readDesign(file));
              if (content !== undefined)
                latest.current({ design: content, designFile: file.name });
            }}
          />
        </label>
        <button
          className="link"
          disabled={busy}
          onClick={() => setBrowse(!browse)}
        >
          Browse GitHub
        </button>
      </div>
      {feature.designFile && (
        <div className="attached">
          <span title={feature.designFile}>📄 {feature.designFile}</span>
          <button
            className="link"
            aria-label="Remove design file"
            onClick={() => change({ design: "", designFile: "" })}
          >
            Remove
          </button>
        </div>
      )}
      {browse && (
        <div className="repo-picker">
          <label>
            Public repository
            <input
              value={repo}
              placeholder="owner/repository"
              disabled={busy}
              onChange={(e) => setRepo(e.target.value)}
            />
          </label>
          <label>
            Branch or tag
            <input
              value={ref}
              placeholder="Default branch"
              disabled={busy}
              onChange={(e) => setRef(e.target.value)}
            />
          </label>
          <button disabled={busy || !repo.trim()} onClick={() => open("")}>
            Browse files
          </button>
          {path && (
            <button
              className="link"
              disabled={busy}
              onClick={() => open(path.split("/").slice(0, -1).join("/"))}
            >
              ↑ Parent folder
            </button>
          )}
          <div className="file-list">
            {files.map((f) => (
              <button
                className="link"
                disabled={busy}
                key={f.path}
                onClick={async () => {
                  if (f.type === "dir") return open(f.path);
                  const result = await run(() =>
                    githubDesign(repo.trim(), f.path, ref.trim()),
                  );
                  if (result) {
                    latest.current(result);
                    setBrowse(false);
                  }
                }}
              >
                {f.type === "dir" ? "▸ " : ""}
                {f.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {busy && <small role="status">Reading file…</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
