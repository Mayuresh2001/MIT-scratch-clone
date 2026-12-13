import React, { createContext, useContext, useReducer } from "react";
import { uid } from "./blocks";
import { removeFromScripts, insertIntoScripts } from "./tree";

// Same cat costume for every sprite, tinted so they're distinguishable.
const HUES = [0, 120, 220, 300, 60, 180];

// Where new sprites appear, far enough apart that they don't start overlapping.
const SPAWN_POINTS = [
  [0, 0], [150, 0], [-150, 0], [0, 110], [0, -110],
  [150, 110], [-150, 110], [150, -110], [-150, -110],
];

export function createSprite(index, overrides = {}) {
  return {
    id: uid(),
    name: index === 0 ? "Cat" : `Cat ${index + 1}`,
    x: 0,
    y: 0,
    direction: 90,
    hue: HUES[index % HUES.length],
    bubble: null, // { kind: "say" | "think", text }
    scripts: [], // free-floating stacks on the canvas: [{ id, x, y, blocks }]
    ...overrides,
  };
}

const firstSprite = createSprite(0);

export const initialState = {
  sprites: [firstSprite],
  selectedSpriteId: firstSprite.id,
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
      const n = state.sprites.length;
      const [x, y] = SPAWN_POINTS[n % SPAWN_POINTS.length];
      const sprite = createSprite(n, { x, y });
      return { ...state, sprites: [...state.sprites, sprite], selectedSpriteId: sprite.id };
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

    // Hero feature: two sprites collided, so they exchange their scripts.
    case "SWAP_SCRIPTS": {
      const [a, b] = action.spriteIds.map((id) => state.sprites.find((s) => s.id === id));
      if (!a || !b) return state;
      return {
        ...state,
        sprites: state.sprites.map((s) =>
          s.id === a.id ? { ...s, scripts: b.scripts } : s.id === b.id ? { ...s, scripts: a.scripts } : s
        ),
      };
    }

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

    case "DELETE_BLOCKS":
      return updateSprite(state, action.spriteId, (s) => ({
        ...s,
        scripts: removeFromScripts(s.scripts, action.blockId).scripts,
      }));

    default:
      return state;
  }
}

// State and dispatch live in separate contexts: `dispatch` never changes, so
// components that only dispatch (e.g. every block on the canvas) don't
// re-render on each animation frame.
const StateContext = createContext(null);
const DispatchContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </DispatchContext.Provider>
  );
}

export const useDispatch = () => useContext(DispatchContext);

export function useStore() {
  return { state: useContext(StateContext), dispatch: useContext(DispatchContext) };
}

export const useSelectedSprite = () => {
  const { state } = useStore();
  return state.sprites.find((s) => s.id === state.selectedSpriteId);
};
