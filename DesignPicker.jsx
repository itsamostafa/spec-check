import React, { useState, useRef } from "react";
import { readDesign, githubFiles, githubDesign } from "./design.js";

export default function DesignPicker({ feature, change }) {
  const [browse, setBrowse] = useState(false),
    [repo, setRepo] = useState(""),
    [ref, setRef] = useState(""),
    [path, setPath] = useState(""),
    [files, setFiles] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [pending, setPending] = useState(null),
    [notice, setNotice] = useState("");
  const call = useRef(0);
  const upload = useRef(null);
  const browseButton = useRef(null);
  const repoField = useRef(null);
  const latest = useRef({ feature, change });
  latest.current = { feature, change };
  React.useEffect(() => () => { call.current++; }, []);
  React.useEffect(() => {
    if (browse) repoField.current?.focus();
  }, [browse]);
  function closeBrowse() {
    call.current++;
    setBusy(false);
    setBrowse(false);
    setError("");
    browseButton.current?.focus();
  }
  async function run(fn) {
    const token = ++call.current;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await fn();
      if (token === call.current) return result;
    } catch (e) {
      if (token === call.current) setError(e.message);
    } finally {
      if (token === call.current) setBusy(false);
    }
  }
  function apply(result) {
    latest.current.change(result);
    setPending(null);
    setNotice("Design guidance imported.");
  }
  function importResult(result) {
    if (latest.current.feature.design.trim() && latest.current.feature.design !== result.design)
      setPending(result);
    else apply(result);
  }
  async function open(dir) {
    const list = await run(() => githubFiles(repo.trim(), dir, ref.trim()));
    if (list) { setPath(dir); setFiles(list); }
  }
  function resetListing() {
    setPath("");
    setFiles(null);
    setError("");
  }
  return (
    <div className="design-picker">
      <label htmlFor="design-guidance">Design system</label>
      <div className="design-composer">
        <textarea id="design-guidance" className="design" dir="auto"
          aria-describedby="design-hint"
          placeholder="Paste design tokens, component rules or brand guidelines…"
          maxLength={50000} value={feature.design}
          onChange={e => {
            setNotice("");
            change({ design: e.target.value, designFile: "" });
          }} />
        {feature.designFile && (
          <div className="attached" key={feature.designFile}>
            <span title={feature.designFile}>Imported · {feature.designFile}</span>
            <button className="link detach" aria-label="Remove design file"
              title="Detach the file reference; keep the imported text"
              onClick={() => {
                change({ designFile: "" });
                setNotice("File detached. Its text is still in the field.");
              }}>Detach</button>
          </div>
        )}
        <div className="design-actions">
          <input ref={upload} type="file" hidden
            accept=".css,.scss,.json,.md,.markdown,.txt,.yaml,.yml,.tokens"
            disabled={busy || !!pending}
            onChange={async e => {
              const file = e.target.files[0]; e.target.value = "";
              if (!file) return;
              const content = await run(() => readDesign(file));
              if (content !== undefined) importResult({ design: content, designFile: file.name });
            }} />
          <button type="button" className="link" disabled={busy || !!pending}
            onClick={() => upload.current?.click()}>
            <span aria-hidden="true">↑</span> Upload file
          </button>
          <button type="button" className="link" ref={browseButton} disabled={!!pending}
            aria-expanded={browse} aria-controls="repo-picker"
            onClick={() => browse ? closeBrowse() : setBrowse(true)}>
            Browse GitHub <span aria-hidden="true">{browse ? "▴" : "▾"}</span>
          </button>
        </div>
      </div>
      <small id="design-hint">Paste or import a text file up to 50 KB. Supported tokens appear in the preview.</small>
      {pending && <div className="import-confirm" role="group" aria-label="Replace design guidance">
        <p><strong>Replace current design guidance?</strong> Your existing text will be replaced by {pending.designFile}.</p>
        <div className="row">
          <button onClick={() => apply(pending)}>Replace guidance</button>
          <button className="link" onClick={() => {setPending(null); setNotice("Import cancelled. Existing guidance kept.");}}>Cancel import</button>
        </div>
      </div>}
      {browse && (
        <div className="repo-picker" id="repo-picker" onKeyDown={e => { if (e.key === "Escape") {e.preventDefault(); closeBrowse();} }}>
          <div className="row repo-heading"><strong>Choose a design file</strong><button className="link" onClick={closeBrowse} aria-label="Close GitHub picker">×</button></div>
          <small>Public GitHub repositories only. For private repositories, upload a downloaded file.</small>
          <label>
            Public repository
            <input ref={repoField} value={repo} placeholder="owner/repository"
              disabled={busy} onChange={e => {setRepo(e.target.value); resetListing();}} />
          </label>
          <label>
            Branch or tag
            <input value={ref} placeholder="Default branch"
              disabled={busy} onChange={e => {setRef(e.target.value); resetListing();}} />
          </label>
          <div className="row">
            <button disabled={busy || !repo.trim()} onClick={() => open("")}>Browse files</button>
            {path && <button className="link" disabled={busy} onClick={() => open(path.split("/").slice(0,-1).join("/"))}>↑ Parent folder</button>}
          </div>
          {files && <small className="repo-path" dir="auto">{path || "Repository root"}</small>}
          {files?.length === 0 && <p>No supported text files in this folder.</p>}
          <div className="file-list">
            {files?.map(f => <button className="link" disabled={busy} key={f.path}
              onClick={async () => {
                if (f.type === "dir") return open(f.path);
                const result = await run(() => githubDesign(repo.trim(), f.path, ref.trim()));
                if (result) { setBrowse(false); importResult(result); browseButton.current?.focus(); }
              }}>{f.type === "dir" ? "▸ " : ""}{f.name}</button>)}
          </div>
        </div>
      )}
      <small role="status" className="design-status">{busy ? "Reading file…" : notice}</small>
      {error && <small role="alert" className="design-status">{error}</small>}
    </div>
  );
}
