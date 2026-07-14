import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  type EdgeProps,
} from '@xyflow/react';
import { EDGE_COLORS } from './nodeConfig';
import type { EdgeType } from '../types';

const handleToPosition: Record<string, Position> = {
  sl: Position.Left,
  sr: Position.Right,
  sb: Position.Bottom,
  tt: Position.Top,
};

function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourceHandleId,
  targetHandleId,
  data,
  selected,
}: EdgeProps) {
  const sourcePosition: Position = handleToPosition[sourceHandleId ?? ''] ?? Position.Bottom;
  const targetPosition: Position = handleToPosition[targetHandleId ?? ''] ?? Position.Top;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const d = data as Record<string, unknown> | undefined;
  const edgeType: EdgeType = (d?.edgeType as EdgeType) ?? 'relation';
  const label = d?.label as string | undefined;
  const noteCount = d?.noteCount as number | undefined;
  const onEdgeClick = d?.onEdgeClick as ((id: string) => void) | undefined;
  const color = EDGE_COLORS[edgeType] ?? '#6B6D70';

  const strokeDasharray =
    edgeType === 'conflict' ? '6 3' : edgeType === 'timeline' ? '2 2' : undefined;

  return (
    <>
      <BaseEdge
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth: selected ? 3 : 2,
          opacity: selected ? 1 : 0.75,
          strokeDasharray,
        }}
      />
      {(label || (noteCount && noteCount > 0)) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
              cursor: 'pointer',
            }}
            onClick={() => onEdgeClick?.(id)}
          >
            <div
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
              style={{
                background: 'var(--pds-background-surface, white)',
                border: `1.5px solid ${color}`,
                color: color,
                boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
                whiteSpace: 'nowrap',
              }}
            >
              {label && <span>{label}</span>}
              {noteCount && noteCount > 0 ? (
                <span
                  className="rounded-full px-1.5 text-white"
                  style={{ background: color, fontSize: 10 }}
                >
                  {noteCount}
                </span>
              ) : null}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export default memo(CustomEdge);
