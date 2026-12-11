import React, { useRef, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import BlockView from "./blocks/BlockView";
import { BLOCK_DEFS, CATEGORIES, PALETTE } from "../model/blocks";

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

export default function Sidebar() {
  // Inputs in the palette are editable, as in Scratch: whatever you type is
  // carried over to the block you drag out.
  const [paletteParams, setPaletteParams] = useState(() =>
    Object.fromEntries(Object.entries(BLOCK_DEFS).map(([type, def]) => [type, { ...def.params }]))
  );
  const sectionRefs = useRef({});

  const setParam = (type) => (key, value) =>
    setPaletteParams((p) => ({ ...p, [type]: { ...p[type], [key]: value } }));

  return (
    <div className="flex flex-none h-full border-r border-gray-200">
      {/* Category rail */}
      <nav className="w-16 flex-none flex flex-col items-center gap-3 py-3 border-r border-gray-200 bg-white">
        {PALETTE.map(({ category }) => (
          <button
            key={category}
            className="flex flex-col items-center gap-1 text-[10px] text-gray-600 hover:text-gray-900 cursor-pointer"
            onClick={() => sectionRefs.current[category]?.scrollIntoView({ behavior: "smooth" })}
          >
            <span className={`w-5 h-5 rounded-full border border-black/10 ${CATEGORIES[category].dot}`} />
            {CATEGORIES[category].label}
          </button>
        ))}
      </nav>

      {/* Block list */}
      <div className="w-64 h-full overflow-y-auto px-3 pb-10">
        {PALETTE.map(({ category, types }) => (
          <section key={category} ref={(el) => (sectionRefs.current[category] = el)} className="pt-3">
            <h2 className="font-bold text-sm text-gray-700 mb-2">{CATEGORIES[category].label}</h2>
            <div className="flex flex-col items-start gap-3">
              {types.map((type) => (
                <PaletteBlock
                  key={type}
                  type={type}
                  params={paletteParams[type]}
                  onParamChange={setParam(type)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
