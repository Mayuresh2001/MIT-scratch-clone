import React, { useLayoutEffect, useRef, useState } from "react";
import CatSprite, { CAT_HEIGHT, CAT_WIDTH } from "./CatSprite";
import { STAGE_HEIGHT, STAGE_WIDTH, useStore } from "../model/store";

// Scratch coordinates -> CSS position inside the 480x360 stage.
// Scratch: origin at the centre, y up.  CSS: origin top-left, y down.
const toScreenX = (x) => STAGE_WIDTH / 2 + x;
const toScreenY = (y) => STAGE_HEIGHT / 2 - y;

function SpriteOnStage({ sprite }) {
  return (
    <div
      className="absolute"
      style={{
        left: toScreenX(sprite.x) - CAT_WIDTH / 2,
        top: toScreenY(sprite.y) - CAT_HEIGHT / 2,
        // Direction 90 (facing right) is the costume's natural orientation.
        transform: `rotate(${sprite.direction - 90}deg)`,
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
      </div>
    </div>
  );
}
