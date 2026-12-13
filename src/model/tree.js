// Pure helpers for editing the block tree. Nothing here mutates its input.
//
// A list of blocks is a "stack". C-blocks (repeat) hold a nested stack in
// `children`. Scratch semantics: grabbing a block takes it *and everything
// below it* in the same stack, so most operations work on "substacks".

import { uid } from "./blocks";

// Cut the substack starting at `blockId` out of `blocks`.
// Returns { blocks, removed } where `removed` is null if not found.
function cutSubstack(blocks, blockId) {
  const idx = blocks.findIndex((b) => b.id === blockId);
  if (idx >= 0) return { blocks: blocks.slice(0, idx), removed: blocks.slice(idx) };

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (!b.children) continue;
    const res = cutSubstack(b.children, blockId);
    if (res.removed) {
      const copy = blocks.slice();
      copy[i] = { ...b, children: res.blocks };
      return { blocks: copy, removed: res.removed };
    }
  }
  return { blocks, removed: null };
}

// Insert `newBlocks` directly after `blockId`, or at the start of the
// C-block `blockId`'s mouth when `inside` is true.
function insertAt(blocks, blockId, newBlocks, inside) {
  let changed = false;
  const out = [];
  for (const b of blocks) {
    if (b.id === blockId) {
      changed = true;
      if (inside) {
        out.push({ ...b, children: [...newBlocks, ...b.children] });
      } else {
        out.push(b, ...newBlocks);
      }
      continue;
    }
    if (b.children && !changed) {
      const children = insertAt(b.children, blockId, newBlocks, inside);
      if (children !== b.children) {
        changed = true;
        out.push({ ...b, children });
        continue;
      }
    }
    out.push(b);
  }
  return changed ? out : blocks;
}

// Remove a substack from whichever script contains it. A script left empty
// is deleted. Returns { scripts, removed }.
export function removeFromScripts(scripts, blockId) {
  let removed = null;
  const out = [];
  for (const sc of scripts) {
    if (!removed) {
      const res = cutSubstack(sc.blocks, blockId);
      if (res.removed) {
        removed = res.removed;
        if (res.blocks.length) out.push({ ...sc, blocks: res.blocks });
        continue;
      }
    }
    out.push(sc);
  }
  return { scripts: out, removed };
}

/**
 * Put `blocks` somewhere described by `target`:
 *   { kind: "canvas", x, y }               new script at a position
 *   { kind: "after",  blockId }            snap below a block
 *   { kind: "inside", blockId }            snap into a C-block's mouth
 *   { kind: "before", scriptId, height }   snap on top of a script
 *                                          (script moves up by `height` so
 *                                           the existing blocks stay put)
 *   { kind: "wrap", scriptId, offset }     `blocks` starts with an empty
 *                                          C-block that wraps around the
 *                                          script; `offset` is where its
 *                                          mouth sits, so the script shifts
 *                                          by it and its blocks stay put
 */
export function insertIntoScripts(scripts, target, blocks) {
  switch (target.kind) {
    case "canvas":
      return [
        ...scripts,
        { id: uid(), x: Math.max(0, target.x), y: Math.max(0, target.y), blocks },
      ];
    case "before":
      return scripts.map((sc) =>
        sc.id === target.scriptId
          ? { ...sc, y: Math.max(0, sc.y - target.height), blocks: [...blocks, ...sc.blocks] }
          : sc
      );
    case "wrap": {
      const [cBlock, ...below] = blocks;
      return scripts.map((sc) =>
        sc.id === target.scriptId
          ? {
              ...sc,
              x: Math.max(0, sc.x - target.offset.x),
              y: Math.max(0, sc.y - target.offset.y),
              blocks: [{ ...cBlock, children: sc.blocks }, ...below],
            }
          : sc
      );
    }
    case "after":
    case "inside":
      return scripts.map((sc) => {
        const next = insertAt(sc.blocks, target.blockId, blocks, target.kind === "inside");
        return next === sc.blocks ? sc : { ...sc, blocks: next };
      });
    default:
      return scripts;
  }
}
