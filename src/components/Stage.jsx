import React, { useLayoutEffect, useRef, useState } from "react";
import CatSprite from "./CatSprite";
import { useStore } from "../model/store";
import { CAT_HEIGHT, CAT_WIDTH, STAGE_HEIGHT, STAGE_WIDTH } from "../model/stage";

// Scratch coordinates -> CSS position inside the 480x360 stage.
// Scratch: origin at the centre, y up.  CSS: origin top-left, y down.
const toScreenX = (x) => STAGE_WIDTH / 2 + x;
const toScreenY = (y) => STAGE_HEIGHT / 2 - y;

// Matches the bubble's max-w-44 and roughly one line of text, used to keep
// bubbles of sprites near the right / top edge inside the stage.
const BUBBLE_MAX_WIDTH = 176;
const BUBBLE_LINE_HEIGHT = 44;

// Drawn separately from the sprite so it doesn't rotate with it.
function Bubble({ sprite }) {
  const { kind, text } = sprite.bubble;
  const left = Math.min(toScreenX(sprite.x) + CAT_WIDTH * 0.2, STAGE_WIDTH - BUBBLE_MAX_WIDTH);
  const bottom = Math.min(
    STAGE_HEIGHT - (toScreenY(sprite.y) - CAT_HEIGHT * 0.35),
    STAGE_HEIGHT - BUBBLE_LINE_HEIGHT
  );
  return (
    <div className="absolute z-20 pointer-events-none" style={{ left, bottom }}>
      <div
        className={`relative max-w-44 border-2 border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 break-words shadow-sm ${
          kind === "think" ? "rounded-[999px]" : "rounded-2xl"
        }`}
      >
        {text || "\u00a0"}
        {kind === "say" ? (
          <span className="absolute -bottom-2 left-4 h-3.5 w-3.5 rotate-45 border-b-2 border-r-2 border-gray-300 bg-white" />
        ) : (
          <>
            <span className="absolute -bottom-3 left-3 h-3 w-3 rounded-full border-2 border-gray-300 bg-white" />
            <span className="absolute -bottom-5 left-1 h-2 w-2 rounded-full border-2 border-gray-300 bg-white" />
          </>
        )}
      </div>
    </div>
  );
}

function SpriteOnStage({ sprite }) {
  return (
    <div
      className="absolute top-0 left-0"
      style={{
        // transform instead of left/top: moving it every frame doesn't trigger layout.
        // Direction 90 (facing right) is the costume's natural orientation.
        transform: `translate(${toScreenX(sprite.x) - CAT_WIDTH / 2}px, ${
          toScreenY(sprite.y) - CAT_HEIGHT / 2
        }px) rotate(${sprite.direction - 90}deg)`,
        filter: `hue-rotate(${sprite.hue}deg)`,
      }}
    >
      <CatSprite />
    </div>
  );
}

/**
 * The stage always works in Scratch units (480x360). It is scaled with a CSS
 * transform to fit the available width, so positions, movement and collision
 * logic never have to care about the screen size.
 */
export default function Stage() {
  const { state } = useStore();
  const wrapperRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / STAGE_WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapperRef} className="w-full" style={{ height: STAGE_HEIGHT * scale }}>
      <div
        className="relative overflow-hidden bg-white border border-gray-300 rounded-lg origin-top-left"
        style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})` }}
      >
        {state.sprites.map((s) => (
          <SpriteOnStage key={s.id} sprite={s} />
        ))}
        {state.sprites.map((s) => s.bubble && <Bubble key={`bubble-${s.id}`} sprite={s} />)}
      </div>
    </div>
  );
}
