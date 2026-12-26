import { restore } from "./workspace.js";
export const defaultEpic = { id: "general", name: "General", description: "" };
export function restoreWorkspace(raw) {
  const data = JSON.parse(raw);
  if (Array.isArray(data))
    return {
      items: restore(raw).map((f) => ({ ...f, epicId: "general" })),
      epics: [defaultEpic],
    };
  if (
    !Array.isArray(data.epics) ||
    !data.epics.length ||
    !Array.isArray(data.items)
  )
    throw Error("Invalid workspace");
  const ids = new Set();
  const epics = data.epics.map((e) => {
    if (
      typeof e.id !== "string" ||
      ids.has(e.id) ||
      typeof e.name !== "string" ||
      typeof e.description !== "string"
    )
      throw Error("Invalid epic");
    ids.add(e.id);
    return { id: e.id, name: e.name, description: e.description };
  });
  const items = data.items.length ? restore(JSON.stringify(data.items)) : [];
  return {
    epics,
    items: items.map((f, i) => ({
      ...f,
      epicId: ids.has(data.items[i].epicId)
        ? data.items[i].epicId
        : epics[0].id,
    })),
  };
}
