export const maxDesign = 50000;
const allowed = /\.(css|scss|json|md|markdown|txt|yaml|yml|tokens)$/i;
export function designName(name) {
  return typeof name === "string" && allowed.test(name);
}
export async function readDesign(file) {
  if (!designName(file.name) || file.size > maxDesign)
    throw Error("Choose a supported text file (up to 50 KB).");
  return await file.text();
}
export function repoURL(repo, path = "", ref = "") {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error("Enter owner/repository.");
  const segments = path.split("/").filter(Boolean);
  if (segments.some((x) => x === ".." || x === "."))
    throw Error("Invalid path.");
  return (
    "https://api.github.com/repos/" +
    repo +
    "/contents/" +
    segments.map(encodeURIComponent).join("/") +
    (ref ? "?ref=" + encodeURIComponent(ref) : "")
  );
}
export async function githubFiles(repo, path, ref) {
  const response = await fetch(repoURL(repo, path, ref), {
    headers: { Accept: "application/vnd.github+json" },
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok)
    throw Error(
      "Could not read repository. Use a public repository or upload a file.",
    );
  const data = await response.json();
  if (!Array.isArray(data)) throw Error("Choose a repository folder.");
  return data
    .filter(
      (x) =>
        x.type === "dir" ||
        (x.type === "file" && designName(x.name) && x.size <= maxDesign),
    )
    .map(({ name, path, type }) => ({ name, path, type }));
}
export async function githubDesign(repo, path, ref) {
  const response = await fetch(repoURL(repo, path, ref), {
    headers: { Accept: "application/vnd.github+json" },
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("Could not read file.");
  const data = await response.json();
  if (
    data.type !== "file" ||
    data.encoding !== "base64" ||
    !designName(data.name) ||
    data.size > maxDesign ||
    typeof data.content !== "string" ||
    data.content.length > 100000
  )
    throw Error("Unsupported design file.");
  const text = new TextDecoder().decode(
    Uint8Array.from(atob(data.content.replace(/\s/g, "")), (c) =>
      c.charCodeAt(0),
    ),
  );
  if (text.length > maxDesign) throw Error("File too large.");
  return {
    design: text,
    designFile: repo + "/" + path + (ref ? " @ " + ref : ""),
  };
}
