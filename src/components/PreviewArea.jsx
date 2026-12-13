import React from "react";
import Stage from "./Stage";
import SpriteList from "./SpriteList";
import Icon from "./Icon";
import { useRuntime } from "../engine/runtime";
import { useStore } from "../model/store";

// Pressing Play while running restarts every script, like Scratch's green flag.
function PlayButton() {
  const { play, running } = useRuntime();
  const { state } = useStore();
  const hasScripts = state.sprites.some((s) => s.scripts.length > 0);

  return (
    <button
      onClick={() => play(state.sprites)}
      disabled={!hasScripts}
      title={hasScripts ? "Play all sprites" : "Add blocks to a sprite first"}
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
        running
          ? "bg-green-100 border-green-500 text-green-800"
          : "bg-white border-gray-300 text-gray-700 cursor-pointer enabled:hover:bg-green-50 enabled:hover:border-green-400"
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
