// node tests/copies.test.mjs
import assert from "node:assert/strict";
import { followCopies, packTargets } from "../js/lib/copies.js";

const node = (id, type, x, y, properties = {}) => ({ id, type, pos: [x, y], properties });
const graphOf = (nodes, groups = []) => {
  const graph = { _groups: groups, getNodeById: (id) => nodes.find((n) => String(n.id) === String(id)) };
  for (const n of nodes) n.graph = graph;
};
// What a frontend does: clone each item, then insert it with a new id, moved.
const insert = (n, id, dx, dy) => {
  const copy = { properties: structuredClone(n.properties) };
  if (n.properties.targets || n.properties.to) packTargets(n, copy);
  return node(id, n.type, n.pos[0] + dx, n.pos[1] + dy, copy.properties);
};

const a = node(5, "KSampler", 100, 50);
const b = node(6, "KSampler", 400, 50);
const group = { id: 1, title: "Load", pos: [0, 0] };
const hint = node(7, "NKDHint", 60.5, 10.25, { targets: [{ node: 5, widget: "steps" }, { node: "6" }, { node: 99 }, { group: 1 }] });
const arrow = node(8, "NKDArrow", 300, 0, { from: null, to: { node: 6, widget: null } });
graphOf([a, b, hint, arrow], [group]);

// New ids overlap the old ones on purpose: 5 -> 6 must not become 6 -> 7.
const copies = [insert(a, 6, 1000.3, 20), insert(b, 7, 1000.3, 20), insert(hint, 8, 1000.3, 20), insert(arrow, 9, 1000.3, 20),
  { id: 2, title: "Load", pos: [1000.3, 20] }];
for (const n of copies.slice(2, 4)) followCopies(n, copies);
assert.deepEqual(copies[2].properties, { targets: [{ node: 6, widget: "steps" }, { node: 7 }, { node: 99 }, { group: 2 }] });
assert.deepEqual(copies[3].properties, { from: null, to: { node: 7, widget: null } });

// Alone, the copy keeps pointing at the original and leaves nothing behind.
const alone = insert(hint, 20, 30, 30);
followCopies(alone, [alone]);
assert.deepEqual(alone.properties, hint.properties);

// Broken data in a shared workflow is ignored.
for (const copied of ["x", [1, null], {}]) {
  const n = node(1, "NKDHint", 0, 0, { targets: [{ node: 5 }, null], copied });
  followCopies(n, [a]);
  assert.deepEqual(n.properties, { targets: [{ node: 5 }, null] });
}

console.log("copies ok");
