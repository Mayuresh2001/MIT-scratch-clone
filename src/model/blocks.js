// Block definitions: the single source of truth for every block type.
//
// A block instance in a script looks like:
//   { id, type, params: { ... }, children?: [block, ...] }
// `children` exists only on C-shaped blocks (repeat).

let nextId = 1;
export const uid = (prefix = "b") => `${prefix}${nextId++}_${Date.now().toString(36)}`;

// Scratch's official category colours. Class names are written out in full
// (not built from strings) so Tailwind can detect and generate them.
export const CATEGORIES = {
  events: { label: "Events", bg: "bg-[#FFBF00]", dot: "bg-[#FFBF00]", border: "border-[#CC9900]" },
  motion: { label: "Motion", bg: "bg-[#4C97FF]", dot: "bg-[#4C97FF]", border: "border-[#3373CC]" },
  looks: { label: "Looks", bg: "bg-[#9966FF]", dot: "bg-[#9966FF]", border: "border-[#774DCB]" },
  control: { label: "Control", bg: "bg-[#FFAB19]", dot: "bg-[#FFAB19]", border: "border-[#CF8B17]" },
};

// `params`   default input values (numbers -> numeric input, strings -> text input)
// `template` how the block reads, left to right:
//            plain strings are labels, { input } is an editable field,
//            { icon } is an icon from public/icons/solid.svg
// `hat`      only valid at the top of a stack (nothing can attach above it)
// `cBlock`   C-shaped, holds nested `children`
export const BLOCK_DEFS = {
  whenFlagClicked: {
    category: "events",
    hat: true,
    params: {},
    template: ["when", { icon: "flag", className: "text-green-600" }, "clicked"],
  },
  move: {
    category: "motion",
    params: { steps: 10 },
    template: ["move", { input: "steps" }, "steps"],
  },
  turnRight: {
    category: "motion",
    params: { degrees: 15 },
    template: ["turn", { icon: "redo" }, { input: "degrees" }, "degrees"],
  },
  turnLeft: {
    category: "motion",
    params: { degrees: 15 },
    template: ["turn", { icon: "undo" }, { input: "degrees" }, "degrees"],
  },
  goTo: {
    category: "motion",
    params: { x: 0, y: 0 },
    template: ["go to x:", { input: "x" }, "y:", { input: "y" }],
  },
  sayFor: {
    category: "looks",
    params: { message: "Hello!", secs: 2 },
    template: ["say", { input: "message" }, "for", { input: "secs" }, "seconds"],
  },
  thinkFor: {
    category: "looks",
    params: { message: "Hmm...", secs: 2 },
    template: ["think", { input: "message" }, "for", { input: "secs" }, "seconds"],
  },
  repeat: {
    category: "control",
    cBlock: true,
    params: { times: 10 },
    template: ["repeat", { input: "times" }],
  },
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
