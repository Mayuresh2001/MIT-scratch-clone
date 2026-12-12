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
import { createBlock } from "../../model/blocks";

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

/**
 * Custom dnd-kit collision detection, implementing Scratch's snapping:
 *  1. pointer over the palette            -> "palette" (delete)
 *  2. pointer outside the code canvas     -> nothing
 *  3. a connection point within 32px      -> the closest one
 *  4. otherwise                           -> "canvas" (free-floating script)
 *
 * Distances are measured from the dragged stack's top-left corner to the
 * connection point, except "before", where the stack's *bottom*-left must
 * line up with the top of the target script.
 */
export function snapCollisionDetection({ collisionRect, droppableRects, droppableContainers, pointerCoordinates }) {
  if (contains(droppableRects.get(PALETTE_ID), pointerCoordinates)) return [{ id: PALETTE_ID }];
  if (!contains(droppableRects.get(CANVAS_ID), pointerCoordinates)) return [];

  let best = null;
  let bestDist = SNAP_DISTANCE;

  for (const container of droppableContainers) {
    const target = container.data.current;
    const rect = droppableRects.get(container.id);
    if (!target?.snap || !rect) continue;

    const dy =
      target.snap === "before" ? collisionRect.bottom - rect.top : collisionRect.top - rect.top;
    const dist = Math.hypot(collisionRect.left - rect.left, dy);
    if (dist < bestDist) {
      best = container.id;
      bestDist = dist;
    }
  }

  return [{ id: best ?? CANVAS_ID }];
}

/**
 * Turn a finished drag into a reducer action (or null for "do nothing").
 * `active` / `over` are dnd-kit's drag-end objects.
 */
export function dropToAction({ active, over, spriteId, canvasScrollEl }) {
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
    target =
      snap.snap === "before"
        ? { kind: "before", scriptId: snap.scriptId, height: dropped.height }
        : { kind: snap.snap, blockId: snap.blockId };
  }

  if (fromPalette) {
    return { type: "ADD_BLOCKS", spriteId, target, blocks: [createBlock(drag.blockType, drag.params)] };
  }
  return { type: "MOVE_BLOCKS", spriteId, blockId: drag.blockId, target };
}
