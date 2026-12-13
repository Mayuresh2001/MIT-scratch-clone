// Drag-and-drop rules for the code editor, kept apart from the components.
//
// Draggables carry `data` describing what is dragged:
//   { source: "palette", blockType, params }
//   { source: "canvas",  blockId, blocks }   (blocks = substack)
//
// Droppables carry `data` describing what a drop there means:
//   id "palette"                       -> delete
//   id "canvas"                        -> new script at the drop position
//   { snap: "after",  blockId }        -> attach below a block
//   { snap: "inside", blockId }        -> attach into a C-block's mouth
//   { snap: "before", scriptId }       -> attach on top of a script

import { createContext, useContext } from "react";
import { BLOCK_DEFS, createBlock } from "../../model/blocks";
import { C_MOUTH_OFFSET } from "./BlockView";

export const PALETTE_ID = "palette";
export const CANVAS_ID = "canvas";

// How close (px) the dragged stack must be to a connection point to snap.
const SNAP_DISTANCE = 32;

// Shared drag state: what is being dragged, plus the canvas scroll element
// (needed to convert screen coordinates into canvas coordinates).
export const DragStateContext = createContext({ activeDrag: null, canvasScrollRef: { current: null } });
export const useDragState = () => useContext(DragStateContext);

const contains = (rect, p) =>
  rect && p && p.x >= rect.left && p.x <= rect.right && p.y >= rect.top && p.y <= rect.bottom;

// Scratch only lets a C-block wrap around a script when its mouth is empty.
function startsWithEmptyCBlock(drag) {
  if (drag?.source === "palette") return Boolean(BLOCK_DEFS[drag.blockType].cBlock);
  const top = drag?.blocks?.[0];
  return Boolean(top && BLOCK_DEFS[top.type].cBlock && top.children.length === 0);
}

/**
 * Custom dnd-kit collision detection, implementing Scratch's snapping:
 *  1. pointer over the palette            -> "palette" (delete)
 *  2. pointer outside the code canvas     -> nothing
 *  3. a connection point within 32px      -> the closest one
 *  4. otherwise                           -> "canvas" (free-floating script)
 *
 * Distances are measured from the dragged stack's top-left corner to the
 * connection point, except "before", where the stack's *bottom*-left must
 * line up with the top of the target script. An empty C-block can instead
 * wrap a script: then its *mouth* is what must line up with the script top.
 * The winning collision carries `data.wrap` so the drop knows which it was.
 */
export function snapCollisionDetection({ active, collisionRect, droppableRects, droppableContainers, pointerCoordinates }) {
  if (contains(droppableRects.get(PALETTE_ID), pointerCoordinates)) return [{ id: PALETTE_ID }];
  if (!contains(droppableRects.get(CANVAS_ID), pointerCoordinates)) return [];

  const canWrap = startsWithEmptyCBlock(active.data.current);
  let best = null;
  let bestDist = SNAP_DISTANCE;
  let bestWraps = false;

  for (const container of droppableContainers) {
    const target = container.data.current;
    const rect = droppableRects.get(container.id);
    if (!target?.snap || !rect) continue;

    const candidates = [];
    if (target.snap === "before") {
      candidates.push({ x: collisionRect.left, y: collisionRect.bottom, wrap: false });
      if (canWrap) {
        candidates.push({
          x: collisionRect.left + C_MOUTH_OFFSET.x,
          y: collisionRect.top + C_MOUTH_OFFSET.y,
          wrap: true,
        });
      }
    } else {
      candidates.push({ x: collisionRect.left, y: collisionRect.top, wrap: false });
    }

    for (const point of candidates) {
      const dist = Math.hypot(point.x - rect.left, point.y - rect.top);
      if (dist < bestDist) {
        best = container.id;
        bestDist = dist;
        bestWraps = point.wrap;
      }
    }
  }

  return best ? [{ id: best, data: { wrap: bestWraps } }] : [{ id: CANVAS_ID }];
}

// Turns dnd-kit's drag-end `active` / `over` / `collisions` into a reducer action, or null.
export function dropToAction({ active, over, collisions, spriteId, canvasScrollEl }) {
  const drag = active.data.current;
  if (!drag || !over) return null;

  const fromPalette = drag.source === "palette";
  const dropped = active.rect.current.translated; // where the stack ended up on screen

  if (over.id === PALETTE_ID) {
    return fromPalette ? null : { type: "DELETE_BLOCKS", spriteId, blockId: drag.blockId };
  }

  let target;
  if (over.id === CANVAS_ID) {
    // Screen position -> canvas position (canvas may be scrolled).
    const scroll = canvasScrollEl ?? { scrollLeft: 0, scrollTop: 0 };
    target = {
      kind: "canvas",
      x: dropped.left - over.rect.left + scroll.scrollLeft,
      y: dropped.top - over.rect.top + scroll.scrollTop,
    };
  } else {
    const snap = over.data.current;
    if (snap.snap === "before" && collisions?.[0]?.data?.wrap) {
      target = { kind: "wrap", scriptId: snap.scriptId, offset: C_MOUTH_OFFSET };
    } else if (snap.snap === "before") {
      target = { kind: "before", scriptId: snap.scriptId, height: dropped.height };
    } else {
      target = { kind: snap.snap, blockId: snap.blockId };
    }
  }

  if (fromPalette) {
    return { type: "ADD_BLOCKS", spriteId, target, blocks: [createBlock(drag.blockType, drag.params)] };
  }
  return { type: "MOVE_BLOCKS", spriteId, blockId: drag.blockId, target };
}
