import { memo, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import BlockView from "./blocks/BlockView";
import { BLOCK_DEFS, CATEGORIES, PALETTE } from "../model/blocks";
import { PALETTE_ID, useDragState } from "./blocks/dnd";

// One block in the palette. Dragging it creates a *new* block on the canvas,
// so the palette copy never moves: the DragOverlay (in App) shows the
// floating preview instead.
function PaletteBlock({ type, params, onParamChange }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { source: "palette", blockType: type, params },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab touch-none ${isDragging ? "opacity-60" : ""}`}
    >
      <BlockView block={{ type, params }} onParamChange={onParamChange} />
    </div>
  );
}

// Memoised so it skips the 30fps re-renders of <App> while sprites animate.
export default memo(function Sidebar() {
  // Inputs in the palette are editable, as in Scratch: whatever you type is
  // carried over to the block you drag out.
  const [paletteParams, setPaletteParams] = useState(() =>
    Object.fromEntries(Object.entries(BLOCK_DEFS).map(([type, def]) => [type, { ...def.params }]))
  );

  // The whole palette is a drop zone: dropping canvas blocks here deletes them.
  const { setNodeRef, isOver } = useDroppable({ id: PALETTE_ID });
  const { activeDrag } = useDragState();
  const deleting = isOver && activeDrag?.source === "canvas";

  const setParam = (type) => (key, value) =>
    setPaletteParams((p) => ({ ...p, [type]: { ...p[type], [key]: value } }));

  return (
    <div
      ref={setNodeRef}
      className={`w-64 flex-none h-full overflow-y-auto px-3 pb-10 border-r border-gray-200 transition-colors ${
        deleting ? "bg-red-50" : ""
      }`}
    >
      {PALETTE.map(({ category, types }) => (
        <section key={category} className="pt-3">
          <h2 className="font-bold text-sm text-gray-700 mb-2">{CATEGORIES[category].label}</h2>
          <div className="flex flex-col items-start gap-3">
            {types.map((type) => (
              <PaletteBlock key={type} type={type} params={paletteParams[type]} onParamChange={setParam(type)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
});
