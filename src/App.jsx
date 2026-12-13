import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import Sidebar from "./components/Sidebar";
import MidArea from "./components/MidArea";
import PreviewArea from "./components/PreviewArea";
import BlockView, { BlockStack } from "./components/blocks/BlockView";
import { DragStateContext, dropToAction, snapCollisionDetection } from "./components/blocks/dnd";
import { useStore } from "./model/store";

// Re-measure drop targets continuously while dragging: block positions can
// change mid-drag (e.g. the canvas scrolls), and there are only a few dozen.
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } };

export default function App() {
  const { state, dispatch } = useStore();

  // A 5px threshold so clicking into a block's input doesn't start a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const [activeDrag, setActiveDrag] = useState(null);
  const canvasScrollRef = useRef(null);
  const dragState = useMemo(() => ({ activeDrag, canvasScrollRef }), [activeDrag]);

  const handleDragStart = ({ active }) => setActiveDrag(active.data.current);
  const handleDragEnd = ({ active, over, collisions }) => {
    const action = dropToAction({
      active,
      over,
      collisions,
      spriteId: state.selectedSpriteId,
      canvasScrollEl: canvasScrollRef.current,
    });
    if (action) dispatch(action);
    setActiveDrag(null);
  };

  return (
    <DragStateContext.Provider value={dragState}>
      <DndContext
        sensors={sensors}
        collisionDetection={snapCollisionDetection}
        measuring={MEASURING}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveDrag(null)}
      >
        <div className="h-screen flex flex-row bg-blue-100 pt-6 font-sans">
          <div className="flex-1 min-w-0 overflow-hidden flex flex-row bg-white border-t border-r border-gray-200 rounded-tr-xl mr-2">
            <Sidebar />
            <MidArea />
          </div>
          <div className="w-1/3 min-w-80 overflow-hidden flex flex-row bg-white border-t border-l border-gray-200 rounded-tl-xl ml-2">
            <PreviewArea />
          </div>
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag?.source === "palette" && (
            <BlockView
              block={{ type: activeDrag.blockType, params: activeDrag.params }}
              className="shadow-lg cursor-grabbing"
            />
          )}
          {activeDrag?.source === "canvas" && (
            <BlockStack blocks={activeDrag.blocks} className="drop-shadow-lg cursor-grabbing" />
          )}
        </DragOverlay>
      </DndContext>
    </DragStateContext.Provider>
  );
}
