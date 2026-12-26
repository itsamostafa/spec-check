import React from "react";
import { Rich } from "./rich.jsx";

// Convert only supported formatting into Markdown; never store or render HTML.
function inline(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return "";
  if (node.tagName === "BR") return "\n";
  const text = Array.from(node.childNodes, child => {
    const value = inline(child);
    return /^(DIV|P|H[1-6])$/.test(child.tagName) ? "\n" + value + "\n" : value;
  }).join("");
  if (!text.trim()) return text;
  switch (node.tagName) {
    case "B": case "STRONG": return "**" + text + "**";
    case "I": case "EM": return "*" + text + "*";
    case "CODE": return "`" + text.replaceAll("`", "") + "`";
    default: {
      // Browser editing engines may emit spans instead of semantic tags.
      const bold = node.style?.fontWeight === "bold" || Number(node.style?.fontWeight) >= 600;
      const italic = node.style?.fontStyle === "italic";
      const wrapped = italic ? "*" + text + "*" : text;
      return bold ? "**" + wrapped + "**" : wrapped;
    }
  }
}
function markdown(root) {
  const blocks = [];
  let run = "";
  const flush = () => { if (run.trim()) blocks.push(run); run = ""; };
  for (const node of root.childNodes) {
    const tag = node.tagName;
    if (tag === "UL" || tag === "OL") {
      flush();
      Array.from(node.children).filter(x => x.tagName === "LI").forEach((li, i) =>
        blocks.push((tag === "OL" ? (i + 1) + ". " : "- ") + inline(li).trim()));
    } else if (/^H[1-6]$/.test(tag)) {
      flush();
      blocks.push("## " + inline(node).trim());
    } else if (tag === "DIV" || tag === "P") {
      flush();
      blocks.push(inline(node).trim());
    } else run += inline(node);
  }
  flush();
  return blocks.join("\n").trim();
}

const formatting = [
  ["Bold", "B", "bold"],
  ["Italic", "I", "italic"],
  ["Heading", "H", "formatBlock", "h3"],
  ["Paragraph", "¶", "formatBlock", "p"],
  ["Bulleted list", "• List", "insertUnorderedList"],
  ["Numbered list", "1. List", "insertOrderedList"],
];

export default function ReviewEditor({ mode, initial, save, cancel }) {
  const dialog = React.useRef(null);
  const editor = React.useRef(null);
  const changed = React.useRef(false);
  const selection = React.useRef(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    dialog.current.showModal();
    editor.current.focus();
  }, []);
  const content = React.useMemo(() => <Rich
    text={initial} className="review-editable" contentEditable
    suppressContentEditableWarning role="textbox" aria-multiline="true"
    aria-label={mode + " rich text editor"} ref={editor}
    onInput={() => { changed.current = true; }}
    onBlur={() => {
      const s = window.getSelection();
      if (s?.rangeCount && editor.current.contains(s.anchorNode) && editor.current.contains(s.focusNode))
        selection.current = s.getRangeAt(0).cloneRange();
    }}
    onPaste={e => {
      e.preventDefault();
      // Plain text only; user can apply formatting with the toolbar.
      document.execCommand("insertText", false, e.clipboardData.getData("text/plain").slice(0, 30000));
      changed.current = true;
    }}
    onDrop={e => e.preventDefault()}
  />, [initial, mode]);
  function format(command, value) {
    editor.current.focus();
    if (selection.current && editor.current.contains(selection.current.commonAncestorContainer)) {
      const s = window.getSelection();
      if (!editor.current.contains(s.anchorNode) || s.isCollapsed) {
        s.removeAllRanges();
        s.addRange(selection.current);
      }
    }
    document.execCommand(command, false, value);
    changed.current = true;
    selection.current = null;
  }
  function submit() {
    const text = changed.current ? markdown(editor.current) : initial;
    if (!text.trim()) return setError("Enter some content before saving.");
    if (text.length > 30000) return setError("Keep this review under 30,000 characters.");
    save(text);
  }
  return (
    <dialog className="review-dialog" ref={dialog} onCancel={e => { e.preventDefault(); cancel(); }} aria-labelledby="review-editor-title">
      <div className="toolbar">
        <h2 id="review-editor-title">Edit {mode.toLowerCase()}</h2>
        <button className="link" onClick={cancel} aria-label="Close editor">×</button>
      </div>
      <div className="format-toolbar" role="toolbar" aria-label="Text formatting">
        {formatting.map(([label, glyph, command, value]) => (
          <button key={label} type="button" className="link" aria-label={label} title={label} onMouseDown={e => e.preventDefault()} onClick={() => format(command, value)}>{glyph}</button>
        ))}
      </div>
      {content}
      {error && <p role="alert">{error}</p>}
      <div className="review-actions">
        <button className="link" onClick={cancel}>Cancel</button>
        <button onClick={submit}>Save changes</button>
      </div>
    </dialog>
  );
}
