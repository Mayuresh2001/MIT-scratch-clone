import React from "react";
import Stage from "./Stage";
import SpriteList from "./SpriteList";

export default function PreviewArea() {
  return (
    <div className="w-full h-full overflow-y-auto p-3 flex flex-col gap-3">
      <Stage />
      <SpriteList />
    </div>
  );
}
