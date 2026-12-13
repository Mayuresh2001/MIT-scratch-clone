// The block interpreter.
//
// Every script runs as a generator. `yield` means "pause until the next
// frame". This mirrors how Scratch schedules scripts:
//   - motion blocks complete instantly (no yield)
//   - repeat yields once at the end of every iteration, so a loop of
//     "move 10" animates smoothly instead of jumping
//   - say/think for N secs keeps yielding until the time is up, so other
//     sprites keep running meanwhile
//
// `sprite` is a plain mutable object { x, y, direction, bubble } owned by the
// runtime; `clock.now()` returns the current time in ms.

import { STAGE_HEIGHT, STAGE_WIDTH } from "../model/stage";

// Inputs are stored as typed text; anything non-numeric counts as 0, like Scratch.
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Trim floating point noise such as 6.1e-16 from sin/cos.
const clean = (v) => Math.round(v * 1e6) / 1e6;

// Scratch keeps directions in the range (-180, 180].
export const normalizeDirection = (d) => {
  const r = (((d + 180) % 360) + 360) % 360 - 180;
  return r === -180 ? 180 : r;
};

// Like Scratch, sprites can't leave the stage: keep the centre on stage.
function setPosition(sprite, x, y) {
  sprite.x = clean(Math.min(STAGE_WIDTH / 2, Math.max(-STAGE_WIDTH / 2, x)));
  sprite.y = clean(Math.min(STAGE_HEIGHT / 2, Math.max(-STAGE_HEIGHT / 2, y)));
}

// Pause for at least one frame, until `ms` have passed.
function* wait(ms, clock) {
  const end = clock.now() + ms;
  do {
    yield;
  } while (clock.now() < end);
}

export function* runBlocks(blocks, sprite, clock) {
  for (const block of blocks) {
    yield* runBlock(block, sprite, clock);
  }
}

function* runBlock(block, sprite, clock) {
  const p = block.params;

  switch (block.type) {
    case "move": {
      // Direction 0 = up, 90 = right, so x uses sin and y uses cos.
      const rad = (sprite.direction * Math.PI) / 180;
      const steps = num(p.steps);
      setPosition(sprite, sprite.x + steps * Math.sin(rad), sprite.y + steps * Math.cos(rad));
      break;
    }

    case "turn":
      sprite.direction = normalizeDirection(sprite.direction + num(p.degrees));
      break;

    case "goTo":
      setPosition(sprite, num(p.x), num(p.y));
      break;

    case "sayFor":
    case "thinkFor": {
      const bubble = { kind: block.type === "sayFor" ? "say" : "think", text: String(p.message ?? "") };
      sprite.bubble = bubble;
      yield* wait(Math.max(0, num(p.secs)) * 1000, clock);
      // Only clear it if no later block replaced the bubble meanwhile.
      if (sprite.bubble === bubble) sprite.bubble = null;
      break;
    }

    case "repeat": {
      const times = Math.round(num(p.times));
      for (let i = 0; i < times; i++) {
        yield* runBlocks(block.children, sprite, clock);
        yield; // one frame per iteration, so the motion is visible
      }
      break;
    }

    default:
      break;
  }
}
