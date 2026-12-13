import React, { createContext, useContext, useReducer } from "react";
import { uid } from "./blocks";
import { removeFromScripts, insertIntoScripts } from "./tree";

export { STAGE_WIDTH, STAGE_HEIGHT } from "./stage";

// A different hue per sprite so multiple cats are distinguishable.
const HUES = [0, 120, 220, 300, 60, 180];

export function createSprite(index, overrides = {}) {
  return {
    id: uid("s"),
    name: index === 0 ? "Cat" : `Cat ${index + 1}`,
    x: 0,
    y: 0,
    direction: 90,
    hue: HUES[index % HUES.length],
    bubble: null, // { kind: 'say' | 'think', text }
    // Each script is a free-floating stack of blocks on the code canvas.
    scripts: [], // [{ id, x, y, blocks: [block, ...] }]
    ...overrides,
  };
}

const firstSprite = createSprite(0);

export const initialState = {
  sprites: [firstSprite],
  selectedSpriteId: firstSprite.id,
  spriteCounter: 1, // used for naming / colouring new sprites
};

// Apply `fn` to the block with `blockId` anywhere in a (nested) block list.
export function mapBlock(blocks, blockId, fn) {
  return blocks.map((b) => {
    if (b.id === blockId) return fn(b);
    if (b.children) return { ...b, children: mapBlock(b.children, blockId, fn) };
    return b;
  });
}

const updateSprite = (state, spriteId, fn) => ({
  ...state,
  sprites: state.sprites.map((s) => (s.id === spriteId ? fn(s) : s)),
});

export function reducer(state, action) {
  switch (action.type) {
    case "ADD_SPRITE": {
      const n = state.spriteCounter;
      // Spread new sprites out so they don't all spawn on top of each other.
      const sprite = createSprite(n, { x: ((n * 90) % 360) - 180, y: ((n * 70) % 200) - 100 });
      return {
        ...state,
        sprites: [...state.sprites, sprite],
        selectedSpriteId: sprite.id,
        spriteCounter: n + 1,
      };
    }

    case "SELECT_SPRITE":
      return { ...state, selectedSpriteId: action.spriteId };

    // One animation frame from the runtime: new x / y / direction / bubble
    // for every sprite, applied in a single update. `updates` is keyed by id.
    case "APPLY_FRAME":
      return {
        ...state,
        sprites: state.sprites.map((s) => (action.updates[s.id] ? { ...s, ...action.updates[s.id] } : s)),
      };

    // Edit an input value on a block (e.g. "move [10] steps").
    case "UPDATE_PARAM":
      return updateSprite(state, action.spriteId, (s) => ({
        ...s,
        scripts: s.scripts.map((sc) => ({
          ...sc,
          blocks: mapBlock(sc.blocks, action.blockId, (b) => ({
            ...b,
            params: { ...b.params, [action.key]: action.value },
          })),
        })),
      }));

    // ---- Code editing (drag and drop) ----

    // New blocks dragged in from the palette.
    case "ADD_BLOCKS":
      return updateSprite(state, action.spriteId, (s) => ({
        ...s,
        scripts: insertIntoScripts(s.scripts, action.target, action.blocks),
      }));

    // Move the substack starting at `blockId` to `target` (see tree.js).
    case "MOVE_BLOCKS":
      return updateSprite(state, action.spriteId, (s) => {
        const { scripts, removed } = removeFromScripts(s.scripts, action.blockId);
        if (!removed) return s;
        return { ...s, scripts: insertIntoScripts(scripts, action.target, removed) };
      });

    // Dropped back on the palette: delete the substack.
    case "DELETE_BLOCKS":
      return updateSprite(state, action.spriteId, (s) => ({
        ...s,
        scripts: removeFromScripts(s.scripts, action.blockId).scripts,
      }));

    default:
      return state;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

export const useSelectedSprite = () => {
  const { state } = useStore();
  return state.sprites.find((s) => s.id === state.selectedSpriteId);
};
