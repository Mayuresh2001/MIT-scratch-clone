import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { runBlocks } from "./interpreter";
import { findNewCollisions } from "./collision";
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
 *
 * Hero feature: after every frame, sprites that just collided swap their
 * scripts and restart them (`onSwap` mirrors the swap into the editor).
 */
export class Runtime {
  constructor({ onFrame, onRunningChange, onSwap = () => {} }) {
    this.onFrame = onFrame;
    this.onRunningChange = onRunningChange;
    this.onSwap = onSwap;
    this.threads = []; // [{ spriteId, gen }] one per script
    this.actors = new Map(); // spriteId -> { x, y, direction, bubble }
    this.programs = new Map(); // spriteId -> scripts it is currently running
    this.touching = new Set(); // sprite pairs currently overlapping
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
    this.programs = new Map(sprites.map((s) => [s.id, s.scripts]));
    this.threads = sprites.flatMap((s) => this.spawnThreads(s.id));
    // Sprites already overlapping at the start must separate before they can swap.
    this.touching = new Set();
    findNewCollisions(this.actors, this.touching);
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

  // One thread (running generator) per script of the sprite's current program.
  spawnThreads(spriteId) {
    const actor = this.actors.get(spriteId);
    return this.programs.get(spriteId).map((sc) => ({ spriteId, gen: runBlocks(sc.blocks, actor, clock) }));
  }

  // Advance every script until its next yield, drop finished ones, then
  // handle collisions and publish the frame.
  step() {
    this.threads = this.threads.filter((t) => !t.gen.next().done);
    this.handleCollisions();
    this.publish();
  }

  // Hero feature: sprites that just collided swap animations.
  handleCollisions() {
    const swapped = new Set();
    for (const [a, b] of findNewCollisions(this.actors, this.touching)) {
      // A sprite swaps at most once per frame (matters with 3+ sprites).
      if (swapped.has(a) || swapped.has(b)) continue;
      swapped.add(a);
      swapped.add(b);
      this.swap(a, b);
    }
  }

  // Exchange the two sprites' scripts and restart both from the top.
  swap(a, b) {
    const programA = this.programs.get(a);
    this.programs.set(a, this.programs.get(b));
    this.programs.set(b, programA);

    // Their old scripts are stopped mid-way, so clear any bubble they left up.
    this.actors.get(a).bubble = null;
    this.actors.get(b).bubble = null;

    this.threads = this.threads.filter((t) => t.spriteId !== a && t.spriteId !== b);
    this.threads.push(...this.spawnThreads(a), ...this.spawnThreads(b));
    this.onSwap(a, b);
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
      onSwap: (a, b) => dispatch({ type: "SWAP_SCRIPTS", spriteIds: [a, b] }),
    });
  }
  useEffect(() => () => runtimeRef.current.stop(), []);

  const play = useCallback(() => runtimeRef.current.start(stateRef.current.sprites), []);

  return <RuntimeContext.Provider value={{ play, running }}>{children}</RuntimeContext.Provider>;
}

export const useRuntime = () => useContext(RuntimeContext);
