// A note copied together with what it points at follows the copy.
//
// The frontend's insert code is not patchable and tells no node the old -> new
// ids. So the copy carries where each target sat relative to the note, and once
// inserted it looks for the same thing at the same place among the new items.

import { resolveTarget } from "./geometry.js";

const refs = (p) => p.targets ?? [p.from, p.to];
const kind = (item) => item.type ?? item.title; // groups have no type

export function packTargets(note, copy) {
  copy.properties.copied = refs(note.properties).map((t) => {
    const res = resolveTarget(note.graph, t);
    const item = res?.node ?? res?.group;
    return item ? [item.pos[0] - note.pos[0], item.pos[1] - note.pos[1], kind(item)] : null;
  });
}

// ponytail: two identical nodes stacked on the same spot are indistinguishable; the first wins.
export function followCopies(note, inserted) {
  const { copied } = note.properties;
  if (!copied) return;
  delete note.properties.copied;
  refs(note.properties).forEach((t, i) => {
    if (!t || !Array.isArray(copied[i])) return;
    const [dx, dy, k] = copied[i];
    const near = (a, b) => Math.abs(a - b) < 1;
    const hit = [...inserted].find((it) =>
      kind(it) === k && near(it.pos[0], note.pos[0] + dx) && near(it.pos[1], note.pos[1] + dy));
    if (hit) t[t.group != null ? "group" : "node"] = hit.id;
  });
}
