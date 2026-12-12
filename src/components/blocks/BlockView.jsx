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

// Renders the label row of a block from its `template`.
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

/**
 * Visual representation of a single block (no drag logic).
 *  - block:          { type, params, children? }
 *  - onParamChange:  (key, value) => void; omit for a read-only block
 *  - mouth:          content rendered inside a C-block (nested blocks)
 */
export default function BlockView({ block, onParamChange, mouth, className = "", style }) {
  const def = BLOCK_DEFS[block.type];
  const cat = CATEGORIES[def.category];
  const seg = `block-seg ${cat.bg} ${cat.border} text-white text-xs font-medium`;

  if (def.cBlock) {
    return (
      <div className={`inline-flex flex-col select-none ${className}`} style={style}>
        <div className={`${seg} block-c-top px-2 py-2`}>
          <BlockLabel block={block} onParamChange={onParamChange} />
        </div>
        <div className="flex flex-row">
          <div className={`${seg} block-c-arm rounded-none border-y-0`} />
          {/* The mouth: nested blocks go here. min-height keeps it droppable when empty. */}
          <div className="min-h-6 min-w-16 py-0.5">{mouth}</div>
        </div>
        <div className={`${seg} block-c-bottom block-tab`} />
      </div>
    );
  }

  return (
    <div
      className={`${seg} block-tab inline-flex px-2 py-2 select-none ${className}`}
      style={style}
    >
      <BlockLabel block={block} onParamChange={onParamChange} />
    </div>
  );
}
