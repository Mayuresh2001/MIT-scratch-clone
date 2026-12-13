import { memo, useCallback } from "react";
import { useDndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import BlockView, { C_MOUTH_OFFSET, C_TOP_HEIGHT } from "./blocks/BlockView";
import { BLOCK_DEFS } from "../model/blocks";
import { useDispatch, useSelectedSprite } from "../model/store";
import { CANVAS_ID, useDragState } from "./blocks/dnd";

// An invisible, zero-height connection point. When the dragged stack is
// close enough (see snapCollisionDetection) it lights up as an insertion
// marker, showing where the stack will attach. For a wrap, the marker is a
// ghost of the repeat's top bar placed where it will land, above the script.
function SnapTarget({ id, data, disabled, position }) {
  const { setNodeRef, isOver } = useDroppable({ id, data, disabled });
  return (
    <div ref={setNodeRef} className={`absolute left-0 h-0 w-full pointer-events-none ${position}`}>
      {isOver && <InsertionMarker />}
    </div>
  );
}

// Separate component so only the one active target subscribes to
// useDndContext, which updates on every pointer move during a drag.
function InsertionMarker() {
  const { collisions } = useDndContext();
  if (collisions?.[0]?.data?.wrap) {
    return (
      <div
        className="absolute w-32 rounded-md border-2 border-dashed border-gray-700/60 bg-gray-700/15 z-10"
        style={{ top: -C_MOUTH_OFFSET.y, left: -C_MOUTH_OFFSET.x, height: C_TOP_HEIGHT }}
      />
    );
  }
  return <div className="absolute -top-0.5 left-0 h-1.5 w-28 rounded-full bg-gray-700/70 z-10" />;
}

/**
 * Renders a stack as a chain: each link holds one block *and the rest of the
 * stack below it*. Grabbing a block therefore drags exactly "this block and
 * everything below", like Scratch, and dnd-kit measures the whole substack.
 *
 * `ghost` is true when an ancestor is being dragged: the link is then faded
 * and its connection points are disabled, so a stack can't drop into itself.
 */
function ChainLink({ blocks, spriteId, ghost = false }) {
  const dispatch = useDispatch();
  const { activeDrag } = useDragState();
  const [block, ...rest] = blocks;
  const def = BLOCK_DEFS[block.type];

  const isDragged = activeDrag?.source === "canvas" && activeDrag.blockId === block.id;
  const isGhost = ghost || isDragged;

  const { setNodeRef, setActivatorNodeRef, listeners, attributes } = useDraggable({
    id: `block-${block.id}`,
    data: { source: "canvas", blockId: block.id, blocks },
    disabled: ghost,
  });

  const onParamChange = useCallback(
    (key, value) => dispatch({ type: "UPDATE_PARAM", spriteId, blockId: block.id, key, value }),
    [dispatch, spriteId, block.id]
  );

  const mouth = def.cBlock ? (
    <div className="relative">
      <SnapTarget
        id={`inside-${block.id}`}
        data={{ snap: "inside", blockId: block.id }}
        disabled={isGhost}
        position="top-0"
      />
      {block.children.length > 0 && <ChainLink blocks={block.children} spriteId={spriteId} ghost={isGhost} />}
    </div>
  ) : null;

  return (
    <div ref={setNodeRef} className={`flex flex-col items-start ${isDragged ? "opacity-40" : ""}`}>
      {/* The drag handle is this block's own row; nested blocks have their own handles. */}
      <div ref={setActivatorNodeRef} {...listeners} {...attributes} className="relative cursor-grab touch-none">
        <BlockView block={block} onParamChange={onParamChange} mouth={mouth} />
        <SnapTarget
          id={`after-${block.id}`}
          data={{ snap: "after", blockId: block.id }}
          disabled={isGhost}
          position="bottom-0"
        />
      </div>
      {rest.length > 0 && <ChainLink blocks={rest} spriteId={spriteId} ghost={isGhost} />}
    </div>
  );
}

// Memoised: script objects are unchanged by animation frames, so the canvas
// doesn't re-render while sprites are moving.
const Script = memo(function Script({ script, spriteId }) {
  const { activeDrag } = useDragState();
  const top = script.blocks[0];
  const wholeScriptDragged = activeDrag?.source === "canvas" && activeDrag.blockId === top.id;

  return (
    <div className="absolute" style={{ left: script.x, top: script.y }}>
      <SnapTarget
        id={`before-${script.id}`}
        data={{ snap: "before", scriptId: script.id }}
        disabled={wholeScriptDragged}
        position="top-0"
      />
      <ChainLink blocks={script.blocks} spriteId={spriteId} />
    </div>
  );
});

export default function MidArea() {
  const sprite = useSelectedSprite();
  const { canvasScrollRef } = useDragState();
  const { setNodeRef } = useDroppable({ id: CANVAS_ID });

  // The scroll container is both the drop zone and the coordinate origin.
  const setRefs = useCallback(
    (el) => {
      setNodeRef(el);
      canvasScrollRef.current = el;
    },
    [setNodeRef, canvasScrollRef]
  );

  return (
    <div className="flex-1 h-full flex flex-col min-w-0">
      <div className="flex-none px-3 py-1.5 border-b border-gray-200 text-xs text-gray-600">
        Code for <span className="font-semibold text-gray-800">{sprite.name}</span>
      </div>
      <div ref={setRefs} className="flex-1 overflow-auto bg-gray-50 relative">
        <div
          className="relative min-w-[1600px] min-h-[1200px]"
          style={{
            backgroundImage: "radial-gradient(circle, rgb(0 0 0 / 0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {sprite.scripts.length === 0 && (
            <p className="absolute top-6 left-6 text-sm text-gray-400 select-none">
              Drag blocks here to build a script for {sprite.name}
            </p>
          )}
          {sprite.scripts.map((sc) => (
            <Script key={sc.id} script={sc} spriteId={sprite.id} />
          ))}
        </div>
      </div>
    </div>
  );
}
