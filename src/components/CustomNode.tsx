import { memo } from 'react';
import { Handle, Position, type NodeProps, NodeResizer } from '@xyflow/react';
import { PText } from '@porsche-design-system/components-react';
import { NODE_COLORS, NODE_LABELS, NODE_EMOJIS } from './nodeConfig';
import type { NodeType } from '../types';

function CustomNode({ data, selected }: NodeProps) {
  const d = data as Record<string, unknown>;
  const nodeType = d.nodeType as NodeType;
  const label = d.label as string;
  const content = d.content as string | undefined;
  const blurred = d.blurred as boolean | undefined;
  const dim = d.dim as boolean | undefined;

  const color = NODE_COLORS[nodeType] ?? '#010205';
  const typLabel = NODE_LABELS[nodeType] ?? nodeType;
  const emoji = NODE_EMOJIS[nodeType] ?? '📝';

  const filter = blurred ? 'blur(4px) grayscale(0.5)' : 'none';
  const opacity = dim ? 0.35 : 1;

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={120}
        minHeight={80}
        lineStyle={{ borderColor: color, borderWidth: 1 }}
        handleStyle={{ width: 8, height: 8, background: color, borderRadius: 2 }}
      />
      <div
        className="relative"
        style={{
          width: '100%',
          height: '100%',
          filter,
          opacity,
          transition: 'filter 0.3s ease, opacity 0.3s ease',
        }}
      >
        {/* Target handle: top only — connections always enter from the top */}
        <Handle type="target" position={Position.Top} id="tt" style={{ background: color, border: '2px solid white', width: 10, height: 10 }} />

        <div
          className="rounded-xl overflow-hidden h-full flex flex-col"
          style={{
            border: selected ? `3px solid ${color}` : `2px solid ${color}30`,
            boxShadow: selected
              ? `0 0 0 4px ${color}30, 0px 8px 24px rgba(0,0,0,0.15)`
              : '0px 4px 16px rgba(0,0,0,0.10)',
            background: 'var(--pds-background-surface, white)',
            transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
          }}
        >
          {/* Header strip — shows node title prominently */}
          <div className="px-3 py-2 flex items-center gap-2 shrink-0" style={{ background: color }}>
            <span style={{ fontSize: 16 }}>{emoji}</span>
            <PText size="x-small" style={{ color: 'white', fontWeight: 700, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {label}
            </PText>
          </div>

          {/* Body */}
          <div className="p-3 flex-1 overflow-hidden flex flex-col gap-1">
            <span
              className="text-xs font-medium px-1.5 py-0.5 rounded shrink-0 self-start"
              style={{ background: `${color}15`, color: color }}
            >
              {typLabel}
            </span>
            {content && (
              <div
                className="text-xs leading-relaxed overflow-hidden mt-1"
                style={{
                  color: 'var(--pds-contrast-medium, #6B6D70)',
                  display: '-webkit-box',
                  WebkitLineClamp: 4,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {content}
              </div>
            )}
          </div>
        </div>

        {/* Source handles: left, right, bottom (NOT top) — connections exit from these sides */}
        <Handle type="source" position={Position.Left} id="sl" style={{ background: color, border: '2px solid white', width: 10, height: 10 }} />
        <Handle type="source" position={Position.Right} id="sr" style={{ background: color, border: '2px solid white', width: 10, height: 10 }} />
        <Handle type="source" position={Position.Bottom} id="sb" style={{ background: color, border: '2px solid white', width: 10, height: 10 }} />
      </div>
    </>
  );
}

export default memo(CustomNode);
