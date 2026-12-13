import React from "react";
import { BLOCK_DEFS, CATEGORIES } from "../../model/blocks";

// Stop events inside inputs from reaching the draggable parent, so clicking
// or typing in a field edits it instead of starting a drag.
const stop = (e) => e.stopPropagation();

function BlockInput({ value, isNumber, onChange }) {
  const text = String(value ?? "");
  return (
    <input
      className="block-input"
      style={{ width: `${Math.max(text.length, 1) + 2}ch` }}
      value={text}
      // Text input (not type="number") so intermediate values like "-" or
      // "" can be typed; the interpreter converts to a number when running.
      inputMode={isNumber ? "decimal" : "text"}
      readOnly={!onChange}
      onChange={(e) => onChange?.(e.target.value)}
      onPointerDown={stop}
      onKeyDown={stop}
    />
  );
}

function BlockLabel({ block, onParamChange }) {
  const def = BLOCK_DEFS[block.type];
  return (
    <div className="flex flex-row flex-nowrap items-center gap-1.5 whitespace-nowrap">
      {def.template.map((part, i) => {
        if (typeof part === "string") return <span key={i}>{part}</span>;
        const isNumber = typeof def.params[part.input] === "number";
        return (
          <BlockInput
            key={i}
            value={block.params[part.input]}
            isNumber={isNumber}
            onChange={onParamChange && ((v) => onParamChange(part.input, v))}
          />
        );
      })}
    </div>
  );
}

// A read-only stack of blocks (used for the drag preview).
export function BlockStack({ blocks, className = "" }) {
  return (
    <div className={`flex flex-col items-start ${className}`}>
      {blocks.map((b) => (
        <BlockView
          key={b.id}
          block={b}
          mouth={b.children?.length ? <BlockStack blocks={b.children} /> : null}
        />
      ))}
    </div>
  );
}

// Fixed C-block dimensions (px). Snapping uses them to locate the mouth
// when a repeat wraps around an existing script, so they live in one place.
export const C_TOP_HEIGHT = 38;
export const C_ARM_WIDTH = 16;
const MOUTH_PADDING = 2; // py-0.5
export const C_MOUTH_OFFSET = { x: C_ARM_WIDTH, y: C_TOP_HEIGHT + MOUTH_PADDING };

/**
 * Visual representation of a single block (no drag logic).
 *  - block:          { type, params, children? }
 *  - onParamChange:  (key, value) => void; omit for a read-only block
 *  - mouth:          content rendered inside a C-block (nested blocks)
 */
export default function BlockView({ block, onParamChange, mouth, className = "" }) {
  const def = BLOCK_DEFS[block.type];
  const cat = CATEGORIES[def.category];
  const seg = `block-seg ${cat.bg} ${cat.border} text-white text-xs font-medium`;

  if (def.cBlock) {
    return (
      <div className={`inline-flex flex-col select-none ${className}`}>
        <div className={`${seg} block-c-top flex items-center px-2`} style={{ height: C_TOP_HEIGHT }}>
          <BlockLabel block={block} onParamChange={onParamChange} />
        </div>
        <div className="flex flex-row">
          <div className={`${seg} block-c-arm rounded-none border-y-0`} style={{ width: C_ARM_WIDTH }} />
          {/* The mouth: nested blocks go here. min-height keeps it droppable when empty. */}
          <div className="min-h-6 min-w-16 py-0.5">{mouth}</div>
        </div>
        <div className={`${seg} block-c-bottom block-tab`} />
      </div>
    );
  }

  return (
    <div className={`${seg} block-tab inline-flex px-2 py-2 select-none ${className}`}>
      <BlockLabel block={block} onParamChange={onParamChange} />
    </div>
  );
}
