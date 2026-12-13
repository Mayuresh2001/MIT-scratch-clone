// Collision detection for the hero feature.
//
// Each sprite gets an axis-aligned hitbox centred on its position. The box is
// smaller than the full costume because the cat image has empty space around
// the tail and ears; using the full image would register "hits" while the
// cats are visibly apart.

import { CAT_HEIGHT, CAT_WIDTH } from "../model/stage";

const HITBOX_SCALE = 0.75;
const HALF_W = (CAT_WIDTH * HITBOX_SCALE) / 2;
const HALF_H = (CAT_HEIGHT * HITBOX_SCALE) / 2;

// Two boxes overlap when their centres are closer than the box size on both axes.
export function spritesOverlap(a, b) {
  return Math.abs(a.x - b.x) < HALF_W * 2 && Math.abs(a.y - b.y) < HALF_H * 2;
}

// Stable key for an unordered pair of sprite ids.
export const pairKey = (idA, idB) => (idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`);

/**
 * Find pairs that *started* touching this frame.
 *
 * `touching` is the set of pairs that were already overlapping. It is updated
 * in place: new contacts are added, separated pairs removed. A pair only
 * counts as a new collision again after it has separated, which stops two
 * sprites that are still overlapping right after a swap from swapping back
 * every frame.
 *
 * `actors` is a Map of id -> { x, y }. Returns [[idA, idB], ...].
 */
export function findNewCollisions(actors, touching) {
  const ids = [...actors.keys()];
  const hits = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const key = pairKey(ids[i], ids[j]);
      if (spritesOverlap(actors.get(ids[i]), actors.get(ids[j]))) {
        if (!touching.has(key)) {
          touching.add(key);
          hits.push([ids[i], ids[j]]);
        }
      } else {
        touching.delete(key);
      }
    }
  }
  return hits;
}
