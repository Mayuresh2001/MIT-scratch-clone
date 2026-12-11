import React, { createContext, useContext, useReducer } from "react";
import { uid, cloneBlocks } from "./blocks";

// Stage uses Scratch coordinates: origin at the centre, y grows upwards,
// direction 90 = facing right, 0 = up.
export const STAGE_WIDTH = 480;
export const STAGE_HEIGHT = 360;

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

    case "DUPLICATE_SPRITE": {
      const src = state.sprites.find((s) => s.id === action.spriteId);
      if (!src) return state;
      const n = state.spriteCounter;
      const sprite = createSprite(n, {
        x: src.x + 40,
        y: src.y - 40,
        direction: src.direction,
        scripts: src.scripts.map((sc) => ({ ...sc, id: uid("sc"), blocks: cloneBlocks(sc.blocks) })),
      });
      return {
        ...state,
        sprites: [...state.sprites, sprite],
        selectedSpriteId: sprite.id,
        spriteCounter: n + 1,
      };
    }

    case "DELETE_SPRITE": {
      if (state.sprites.length <= 1) return state; // always keep one sprite
      const sprites = state.sprites.filter((s) => s.id !== action.spriteId);
      const selectedSpriteId =
        state.selectedSpriteId === action.spriteId ? sprites[0].id : state.selectedSpriteId;
      return { ...state, sprites, selectedSpriteId };
    }

    case "SELECT_SPRITE":
      return { ...state, selectedSpriteId: action.spriteId };

    // Position / direction / bubble changes, from stage dragging or the runtime.
    case "SET_SPRITE_PROPS":
      return updateSprite(state, action.spriteId, (s) => ({ ...s, ...action.props }));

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
