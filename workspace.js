import { validate } from "./prototype.js";
import { modes } from "./review.js";
export const storage = "speccheck.features.v1";
export function restore(raw) {
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries) || !entries.length)
    throw Error("Missing workspace");
  return entries.map((item) => {
    if (
      ![item.name, item.story, item.design].every((x) => typeof x === "string")
    )
      throw Error("Invalid fields");
    const reviews = Object.fromEntries(
      modes
        .filter((m) => typeof item.reviews?.[m] === "string")
        .map((m) => [m, item.reviews[m]]),
    );
    const flow = item.flow ? validate(JSON.stringify(item.flow)) : null;
    return {
      name: item.name,
      story: item.story,
      design: item.design,
      designFile: typeof item.designFile === "string" ? item.designFile : "",
      reviews,
      flow,
      stale: !!item.stale,
      source: flow && typeof item.source === "string" ? item.source : null,
    };
  });
}
export function revise(item, patch) {
  const changesStory = "story" in patch && patch.story !== item.story;
  const stale =
    !!item.flow &&
    (item.stale ||
      changesStory ||
      ("name" in patch && patch.name !== item.name));
  return {
    ...item,
    ...patch,
    stale,
    reviews: changesStory ? {} : item.reviews,
  };
}
export function canExport(item) {
  return !!item.name.trim() && !!item.story.trim() && !item.stale;
}
export function completed(turn, busy, error, question) {
  return (
    !!question &&
    !busy &&
    !error &&
    turn?.question === question &&
    !turn.failed &&
    !turn.stopped &&
    !turn.blocked &&
    !!turn.answer?.trim()
  );
}
