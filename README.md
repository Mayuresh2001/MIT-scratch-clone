# Scratch Playground

A Scratch-style visual programming playground built with React. Drag Motion, Looks and Control blocks into scripts, give each sprite its own code, press **Play** to animate every sprite at once, and watch sprites **swap animations when they collide**.

## Getting started

Requires **Node.js 20.19+ or 22.12+**.

```bash
pnpm install      # or: npm install
pnpm start        # or: npm start  → http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm start` | Dev server with hot reload on port 3000 |
| `pnpm build` | Production build into `dist/` |
| `pnpm preview` | Serve the production build locally |

**Stack:** React 19 · Vite 8 · Tailwind CSS 4 · `@dnd-kit/core` 6 · JavaScript

## Features

### 1. Motion and Control blocks
| Block | Behaviour |
|---|---|
| **move [10] steps** | Moves in the sprite's current direction. Negative values move backwards. |
| **turn [15] degrees** | Positive turns clockwise, negative anticlockwise. |
| **go to x: [0] y: [0]** | Jumps to a stage position. The centre is (0, 0) and y points up, as in Scratch. |
| **repeat [10]** *(Control)* | Runs the blocks inside it N times, one iteration per frame, so the motion is visible. |

### 2. Looks blocks
| Block | Behaviour |
|---|---|
| **say [Hello!] for [2] seconds** | Shows a speech bubble, then clears it. |
| **think [Hmm...] for [2] seconds** | Shows a thought bubble, then clears it. |

**Drag and drop works as in Scratch:**
- Drag a block from the palette onto the canvas to start a new script.
- Drop it near another block to **snap** it below, inside a **repeat**, or on top of a script. A dark bar shows where it will attach.
- Drop an **empty repeat** so its mouth lines up with the top of a script to **wrap** the repeat around the script. A dashed outline shows the wrap.
- Grabbing a block drags **it and every block below it**. Grabbing one from the middle of a stack splits the stack.
- Drop blocks back onto the palette to **delete** them (the palette turns red).
- All inputs are editable, both in the palette and on the canvas.

### 3. Multiple sprites
- **Add sprite** creates a new cat. Each sprite has its own colour and a starting position that doesn't overlap the others.
- Click a sprite in the list to select it. The code area then shows and edits **that sprite's scripts**, so every block is available to every sprite.
- **Play** runs every script of every sprite at the same time. Pressing it again restarts them.

### 4. Hero feature: collision-based animation swap
When two sprites collide, they **exchange their scripts** and both restart.

**Try the example from the brief:**
1. **Cat** (selected by default): drag in `repeat [20]` and put `move [10] steps` inside it.
2. Click **Add sprite**. **Cat 2** appears to the right at (150, 0). Give it `repeat [20]` containing `move [-10] steps`.
3. Press **Play**. The cats move towards each other and collide. Cat 1 now moves −10 and Cat 2 moves +10, so they part in opposite directions.
4. Select each cat: the code area now shows the swapped scripts.

**How it works**
- **Hitbox:** each sprite gets a box centred on its position, 75% of the costume size, because the cat image has empty space around it. The overlap check runs after every frame.
- **Swap only when contact starts:** a pair swaps only at the moment it *starts* touching. It must separate before it can swap again. Without this, two cats that are still overlapping right after a swap would swap back every frame and get stuck.
- **Already overlapping at Play:** sprites that overlap when Play is pressed must separate before they can swap.
- **Three or more sprites:** each sprite swaps at most once per frame.
- **Interrupted bubbles:** a say/think bubble from a script interrupted by a swap is cleared.
- **Editor stays in sync:** the swap is also applied to the editor, so the code shown always matches what each sprite is doing.

## Architecture

```
src/
├── model/                  state and data (no UI)
│   ├── blocks.js           block definitions: category, default inputs, label template
│   ├── tree.js             pure helpers to insert / remove substacks in the block tree
│   ├── store.jsx           app state (sprites + their scripts) via useReducer + Context
│   └── stage.js            stage and costume dimensions
├── engine/                 running scripts
│   ├── interpreter.js      generator-based block interpreter
│   ├── runtime.jsx         30 fps frame loop, Play, collision → swap
│   └── collision.js        hitbox overlap + "newly touching" detection
└── components/
    ├── Sidebar.jsx         block palette (drag source, delete zone)
    ├── MidArea.jsx         code canvas: scripts, snapping targets
    ├── blocks/BlockView.jsx  renders any block from its template
    ├── blocks/dnd.js       drag-and-drop rules (snapping, drop → action)
    ├── PreviewArea.jsx     Play button + stage + sprite list
    ├── Stage.jsx           sprites and bubbles in Scratch coordinates
    └── SpriteList.jsx      select / add sprites
```

### Key design decisions
- **Blocks are data.** Each block is described by a `template` such as `["move", { input: "steps" }, "steps"]`. One component renders every block, and the interpreter handles behaviour in a single `switch`.
- **Scripts are generators.** `yield` means "wait for the next frame", which mirrors how Scratch schedules scripts:
  - motion blocks finish instantly;
  - `repeat` yields after every iteration;
  - `say/think for N seconds` keeps yielding until the time is up, so all sprites run concurrently without threads or timers.
- **The runtime lives outside React.** During a run, sprite positions are plain objects mutated 30 times a second, matching Scratch's frame rate. Each frame is pushed to React in **one** `APPLY_FRAME` update.
- **Stage in Scratch units.** The stage is always 480×360 with the origin at the centre, and is scaled with CSS to fit. Movement and collision maths never depend on the screen size.
- **Stacks render as chains.** Each block's element contains the rest of the stack below it. Dragging a block therefore naturally carries everything beneath it, and the drag preview is exactly that subtree.
- **Custom snapping.** A dnd-kit collision-detection function snaps the dragged stack to the nearest connection point within 32 px. Otherwise the drop lands free on the canvas, or deletes the stack if the pointer is over the palette.
- **Scope.** Only the blocks and features in the assignment brief are implemented.
