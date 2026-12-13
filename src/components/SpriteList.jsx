import React from "react";
import CatSprite from "./CatSprite";
import Icon from "./Icon";
import { useStore } from "../model/store";

// Lists every sprite. Clicking one selects it, so the code area shows and
// edits that sprite's scripts. "+" creates a new sprite.
export default function SpriteList() {
  const { state, dispatch } = useStore();

  return (
    <div className="border border-gray-200 rounded-lg bg-gray-50 p-2">
      <h2 className="font-bold text-sm text-gray-700 mb-2">Sprites</h2>
      <div className="flex flex-row flex-wrap gap-2">
        {state.sprites.map((s) => {
          const selected = s.id === state.selectedSpriteId;
          return (
            <button
              key={s.id}
              onClick={() => dispatch({ type: "SELECT_SPRITE", spriteId: s.id })}
              className={`w-20 flex flex-col items-center gap-1 rounded-lg border-2 bg-white p-1 cursor-pointer ${
                selected ? "border-[#4C97FF] shadow" : "border-transparent hover:border-gray-300"
              }`}
            >
              <span style={{ filter: `hue-rotate(${s.hue}deg)` }}>
                <CatSprite size={44} />
              </span>
              <span className="text-xs text-gray-700 truncate max-w-full">{s.name}</span>
            </button>
          );
        })}

        <button
          onClick={() => dispatch({ type: "ADD_SPRITE" })}
          title="Add sprite"
          className="w-20 min-h-20 flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:text-[#4C97FF] hover:border-[#4C97FF] cursor-pointer"
        >
          <Icon name="plus" size={18} />
          <span className="text-xs">Add sprite</span>
        </button>
      </div>
    </div>
  );
}
