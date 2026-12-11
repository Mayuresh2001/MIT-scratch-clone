import React, { useState } from "react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import Sidebar from "./components/Sidebar";
import MidArea from "./components/MidArea";
import PreviewArea from "./components/PreviewArea";
import BlockView from "./components/blocks/BlockView";

export default function App() {
  // The pointer must move 5px before a drag starts, so plain clicks
  // (e.g. focusing an input or clicking a script to run it) still work.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // What is currently being dragged (drives the floating preview).
  const [activeDrag, setActiveDrag] = useState(null);

  const handleDragStart = ({ active }) => setActiveDrag(active.data.current);
  const handleDragEnd = () => {
    // Step 3: create / move / snap / delete blocks based on where it was dropped.
    setActiveDrag(null);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDrag(null)}
    >
      <div className="bg-blue-100 pt-6 font-sans">
        <div className="h-screen overflow-hidden flex flex-row">
          <div className="flex-1 h-screen overflow-hidden flex flex-row bg-white border-t border-r border-gray-200 rounded-tr-xl mr-2">
            <Sidebar />
            <MidArea />
          </div>
          <div className="w-1/3 h-screen overflow-hidden flex flex-row bg-white border-t border-l border-gray-200 rounded-tl-xl ml-2">
            <PreviewArea />
          </div>
        </div>
      </div>

      {/* Floating copy that follows the cursor while dragging. */}
      <DragOverlay dropAnimation={null}>
        {activeDrag?.source === "palette" && (
          <BlockView
            block={{ type: activeDrag.blockType, params: activeDrag.params }}
            className="shadow-lg cursor-grabbing"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
