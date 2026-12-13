import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { runBlocks } from "./interpreter";
import { useStore } from "../model/store";

// Scratch runs at 30 frames per second; matching it keeps loops the same speed.
const FRAME_MS = 1000 / 30;

const clock = { now: () => performance.now() };

/**
 * Runs scripts frame by frame, outside React.
 *
 * While running, each sprite's live position lives in a plain object here
 * (cheap to mutate 30 times a second). After every frame the new values are
 * handed to `onFrame`, which pushes them into React state in one update.
 */
export class Runtime {
  constructor({ onFrame, onRunningChange }) {
    this.onFrame = onFrame;
    this.onRunningChange = onRunningChange;
    this.threads = []; // [{ spriteId, gen }] one per script
    this.actors = new Map(); // spriteId -> { x, y, direction, bubble }
    this.rafId = null;
    this.lastFrame = 0;
  }

  get running() {
    return this.rafId !== null;
  }

  // Start every script of every sprite (pressing Play again restarts).
  start(sprites) {
    this.stop();
    this.actors = new Map(
      sprites.map((s) => [s.id, { x: s.x, y: s.y, direction: s.direction, bubble: null }])
    );
    this.threads = sprites.flatMap((s) =>
      s.scripts.map((sc) => ({ spriteId: s.id, gen: runBlocks(sc.blocks, this.actors.get(s.id), clock) }))
    );
    this.step(); // first frame runs immediately, like Scratch
    if (this.threads.length) {
      this.lastFrame = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
      this.onRunningChange(true);
    }
  }

  stop() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const wasRunning = this.rafId !== null;
    this.rafId = null;
    this.threads = [];
    if (wasRunning) this.onRunningChange(false);
  }

  loop = (time) => {
    if (time - this.lastFrame >= FRAME_MS - 1) {
      this.lastFrame = time;
      this.step();
    }
    if (this.threads.length) {
      this.rafId = requestAnimationFrame(this.loop);
    } else {
      this.rafId = null;
      this.onRunningChange(false);
    }
  };

  // Advance every script until its next yield, drop finished ones, publish.
  step() {
    this.threads = this.threads.filter((t) => !t.gen.next().done);
    this.publish();
  }

  publish() {
    const updates = {};
    for (const [id, a] of this.actors) {
      updates[id] = { x: a.x, y: a.y, direction: a.direction, bubble: a.bubble };
    }
    this.onFrame(updates);
  }
}

const RuntimeContext = createContext(null);

export function RuntimeProvider({ children }) {
  const { state, dispatch } = useStore();
  const [running, setRunning] = useState(false);

  // Always read the latest sprites when Play is pressed.
  const stateRef = useRef(state);
  stateRef.current = state;

  const runtimeRef = useRef(null);
  if (!runtimeRef.current) {
    runtimeRef.current = new Runtime({
      onFrame: (updates) => dispatch({ type: "APPLY_FRAME", updates }),
      onRunningChange: setRunning,
    });
  }
  useEffect(() => () => runtimeRef.current.stop(), []);

  const play = useCallback(() => runtimeRef.current.start(stateRef.current.sprites), []);

  return <RuntimeContext.Provider value={{ play, running }}>{children}</RuntimeContext.Provider>;
}

export const useRuntime = () => useContext(RuntimeContext);
