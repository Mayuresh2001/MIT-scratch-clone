import React from "react";
import Stage from "./Stage";
import SpriteList from "./SpriteList";
import Icon from "./Icon";
import { useRuntime } from "../engine/runtime";

// Starts every sprite's scripts at once. Pressing it again restarts them.
function PlayButton() {
  const { play, running } = useRuntime();
  return (
    <button
      onClick={play}
      title="Play all sprites"
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold cursor-pointer border transition-colors ${
        running
          ? "bg-green-100 border-green-500 text-green-800"
          : "bg-white border-gray-300 text-gray-700 hover:bg-green-50 hover:border-green-400"
      }`}
    >
      <Icon name="flag" size={16} className="text-green-600" />
      {running ? "Running…" : "Play"}
    </button>
  );
}

export default function PreviewArea() {
  return (
    <div className="w-full h-full overflow-y-auto p-3 flex flex-col gap-3">
      <div className="flex items-center">
        <PlayButton />
      </div>
      <Stage />
      <SpriteList />
    </div>
  );
}
