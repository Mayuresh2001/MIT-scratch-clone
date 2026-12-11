// Block definitions: the single source of truth for every block type.
//
// A block instance in a script looks like:
//   { id, type, params: { ... }, children?: [block, ...] }
// `children` exists only on C-shaped blocks (repeat).

let nextId = 1;
export const uid = (prefix = "b") => `${prefix}${nextId++}_${Date.now().toString(36)}`;

export const CATEGORIES = {
  events: { label: "Events", color: "bg-yellow-500", border: "border-yellow-600" },
  motion: { label: "Motion", color: "bg-blue-500", border: "border-blue-600" },
  looks: { label: "Looks", color: "bg-purple-500", border: "border-purple-600" },
  control: { label: "Control", color: "bg-yellow-600", border: "border-yellow-700" },
};

// `params` holds default input values. Each definition also says whether it
// is a hat (only valid at the top of a stack) or a C-block (has children).
export const BLOCK_DEFS = {
  whenFlagClicked: { category: "events", hat: true, params: {} },
  move: { category: "motion", params: { steps: 10 } },
  turnRight: { category: "motion", params: { degrees: 15 } },
  turnLeft: { category: "motion", params: { degrees: 15 } },
  goTo: { category: "motion", params: { x: 0, y: 0 } },
  sayFor: { category: "looks", params: { message: "Hello!", secs: 2 } },
  thinkFor: { category: "looks", params: { message: "Hmm...", secs: 2 } },
  repeat: { category: "control", cBlock: true, params: { times: 10 } },
};

// Order in which blocks appear in the palette, grouped by category.
export const PALETTE = [
  { category: "events", types: ["whenFlagClicked"] },
  { category: "motion", types: ["move", "turnRight", "turnLeft", "goTo"] },
  { category: "looks", types: ["sayFor", "thinkFor"] },
  { category: "control", types: ["repeat"] },
];

export function createBlock(type, params) {
  const def = BLOCK_DEFS[type];
  if (!def) throw new Error(`Unknown block type: ${type}`);
  const block = { id: uid("b"), type, params: { ...def.params, ...params } };
  if (def.cBlock) block.children = [];
  return block;
}

// Deep-copy a list of blocks giving every block a fresh id (used when
// duplicating a sprite's scripts so ids stay unique across the app).
export function cloneBlocks(blocks) {
  return blocks.map((b) => ({
    ...b,
    id: uid("b"),
    params: { ...b.params },
    ...(b.children ? { children: cloneBlocks(b.children) } : {}),
  }));
}
