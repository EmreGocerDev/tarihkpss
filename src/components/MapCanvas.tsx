import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type OnConnect,
  type NodeTypes,
  type EdgeTypes,
  BackgroundVariant,
  Panel,
  SelectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  PHeading,
  PText,
  PSpinner,
  PInlineNotification,
  PTag,
  PDivider,
  PButton,
  PIcon,
} from '@porsche-design-system/components-react';
import type { Workspace, MapNode, MapEdge, EdgeNote, NodeType } from '../types';
import { getNodes, getEdges, getEdgeNotes, updateNode, createEdge, deleteNode, deleteEdge } from '../lib/api';
import { useTheme } from '../lib/theme';
import { NODE_COLORS, NODE_LABELS, NODE_EMOJIS, ALL_NODE_TYPES } from './nodeConfig';
import CustomNode from './CustomNode';
import CustomEdge from './CustomEdge';
import NodePanel from './NodePanel';
import EdgePanel from './EdgePanel';

const nodeTypes: NodeTypes = { custom: CustomNode };
const edgeTypes: EdgeTypes = { custom: CustomEdge };

interface Props {
  workspace: Workspace;
  onBack: () => void;
}

function toFlowNode(n: MapNode, timelineYear: number | null, timelineEnabled: boolean): Node {
  let blurred = false;
  let dim = false;
  if (timelineEnabled && timelineYear !== null) {
    if (n.year_start !== null || n.year_end !== null) {
      const ys = n.year_start ?? -9999;
      const ye = n.year_end ?? 9999;
      if (timelineYear < ys || timelineYear > ye) blurred = true;
    } else {
      dim = true;
    }
  }
  return {
    id: n.id,
    type: 'custom',
    position: { x: n.pos_x, y: n.pos_y },
    width: n.width,
    height: n.height,
    style: { width: n.width, height: n.height },
    data: { label: n.title, nodeType: n.type, content: n.content, blurred, dim },
  };
}

function toFlowEdge(e: MapEdge, noteCount: number, onEdgeClick: (id: string) => void, sourceHandle?: string | null, targetHandle?: string | null): Edge {
  return {
    id: e.id,
    source: e.source_node_id,
    target: e.target_node_id,
    sourceHandle: sourceHandle ?? undefined,
    targetHandle: targetHandle ?? 'tt',
    type: 'custom',
    data: { edgeType: e.edge_type, label: e.label, noteCount, onEdgeClick },
  };
}

export default function MapCanvas({ workspace, onBack }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const [mapNodes, setMapNodes] = useState<MapNode[]>([]);
  const [mapEdges, setMapEdges] = useState<MapEdge[]>([]);
  const [edgeNotes, setEdgeNotes] = useState<EdgeNote[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [timelineEnabled, setTimelineEnabled] = useState(false);
  const [timelineYear, setTimelineYear] = useState(1299);
  const [showTimelineDetails, setShowTimelineDetails] = useState(false);
  const [nodePanelExpanded, setNodePanelExpanded] = useState(true);

  const yearRange = useMemo(() => {
    const years = mapNodes
      .filter((n) => n.year_start !== null || n.year_end !== null)
      .flatMap((n) => [n.year_start, n.year_end].filter((y): y is number => y !== null));
    if (years.length === 0) return { min: 1000, max: 2000 };
    return { min: Math.min(...years), max: Math.max(...years) };
  }, [mapNodes]);

  useEffect(() => {
    if (timelineEnabled && mapNodes.length > 0) {
      setTimelineYear((prev) => Math.max(yearRange.min, Math.min(yearRange.max, prev)));
    }
  }, [timelineEnabled, yearRange]);

  const [nodePanel, setNodePanel] = useState<{ open: boolean; node: MapNode | null; defaultType: NodeType; defaultPos: { x: number; y: number } }>({
    open: false, node: null, defaultType: 'state', defaultPos: { x: 200, y: 200 },
  });

  const [edgePanel, setEdgePanel] = useState<{ open: boolean; edge: MapEdge | null }>({
    open: false, edge: null,
  });
  const [nodePopup, setNodePopup] = useState<{ open: boolean; node: MapNode | null }>({
    open: false, node: null,
  });

  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadAll();
    return () => { if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current); };
  }, [workspace.id]);

  useEffect(() => {
    setNodes((prev) => prev.map((n) => {
      const mapNode = mapNodes.find((mn) => mn.id === n.id);
      if (!mapNode) return n;
      let blurred = false;
      let dim = false;
      if (timelineEnabled && !showTimelineDetails) {
        if (mapNode.year_start !== null || mapNode.year_end !== null) {
          const ys = mapNode.year_start ?? -9999;
          const ye = mapNode.year_end ?? 9999;
          if (timelineYear < ys || timelineYear > ye) blurred = true;
        } else {
          dim = true;
        }
      }
      return { ...n, data: { ...(n.data as object), blurred, dim } };
    }));
  }, [timelineEnabled, timelineYear, showTimelineDetails, mapNodes]);

  async function loadAll() {
    try {
      setLoading(true);
      const [ns, es, ens] = await Promise.all([
        getNodes(workspace.id), getEdges(workspace.id), getEdgeNotes(workspace.id),
      ]);
      setMapNodes(ns); setMapEdges(es); setEdgeNotes(ens);
      setNodes(ns.map((n) => toFlowNode(n, timelineYear, timelineEnabled)));
      setEdges(es.map((e) => toFlowEdge(e, ens.filter((en) => en.edge_id === e.id).length, handleEdgeClick, e.source_handle, e.target_handle)));
    } catch {
      setError('Veriler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }

  function handleEdgeClick(edgeId: string) {
    const edge = mapEdges.find((e) => e.id === edgeId);
    if (edge) setEdgePanel({ open: true, edge });
  }

  const onConnect: OnConnect = useCallback(
    async (connection) => {
      if (!connection.source || !connection.target) return;
      try {
        const created = await createEdge(workspace.id, connection.source, connection.target, '', 'relation', connection.sourceHandle, connection.targetHandle);
        setMapEdges((prev) => [...prev, created]);
        setEdges((prev) => addEdge(toFlowEdge(created, 0, handleEdgeClick, created.source_handle, created.target_handle), prev));
        setEdgePanel({ open: true, edge: created });
      } catch {
        setError('Bağlantı oluşturulamadı.');
      }
    },
    [workspace.id]
  );

  const onNodeDragStop = useCallback(
    async (_event: MouseEvent | TouchEvent, node: Node) => {
      try {
        const w = node.width ?? 200;
        const h = node.height ?? 120;
        await updateNode(node.id, { pos_x: node.position.x, pos_y: node.position.y, width: w, height: h });
        setMapNodes((prev) => prev.map((n) => n.id === node.id ? { ...n, pos_x: node.position.x, pos_y: node.position.y, width: w, height: h } : n));
      } catch { /* non-critical */ }
    },
    []
  );

  const onSelectionDragStop = useCallback(
    async (_event: React.MouseEvent, selectedNodes: Node[]) => {
      for (const n of selectedNodes) {
        try {
          const w = n.width ?? 200;
          const h = n.height ?? 120;
          await updateNode(n.id, { pos_x: n.position.x, pos_y: n.position.y, width: w, height: h });
          setMapNodes((prev) => prev.map((mn) => mn.id === n.id ? { ...mn, pos_x: n.position.x, pos_y: n.position.y, width: w, height: h } : mn));
        } catch { /* non-critical */ }
      }
    },
    []
  );

  const onEdgesDelete = useCallback(
    async (edgesToDelete: Edge[]) => {
      for (const e of edgesToDelete) {
        try {
          await deleteEdge(e.id);
        } catch { /* non-critical */ }
      }
      const ids = new Set(edgesToDelete.map((e) => e.id));
      setMapEdges((prev) => prev.filter((e) => !ids.has(e.id)));
      setEdgeNotes((prev) => prev.filter((n) => !ids.has(n.edge_id)));
    },
    []
  );

  const onNodesDelete = useCallback(
    async (nodesToDelete: Node[]) => {
      for (const n of nodesToDelete) {
        try {
          await deleteNode(n.id);
        } catch { /* non-critical */ }
      }
      const ids = new Set(nodesToDelete.map((n) => n.id));
      setMapNodes((prev) => prev.filter((n) => !ids.has(n.id)));
      setMapEdges((prev) => prev.filter((e) => !ids.has(e.source_node_id) && !ids.has(e.target_node_id)));
    },
    []
  );

  const onEdgeDoubleClick = useCallback(
    (_event: React.MouseEvent, edge: Edge) => {
      const mapEdge = mapEdges.find((e) => e.id === edge.id);
      if (mapEdge) setEdgePanel({ open: true, edge: mapEdge });
    },
    [mapEdges]
  );

  const onNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      const mapNode = mapNodes.find((n) => n.id === node.id);
      if (mapNode) setNodePopup({ open: true, node: mapNode });
    },
    [mapNodes]
  );

  function handleNodeCreated(node: MapNode) {
    setMapNodes((prev) => [...prev, node]);
    setNodes((prev) => [...prev, toFlowNode(node, timelineYear, timelineEnabled)]);
  }

  function handleNodeUpdated(node: MapNode) {
    setMapNodes((prev) => prev.map((n) => (n.id === node.id ? node : n)));
    setNodes((prev) => prev.map((n) => n.id === node.id ? toFlowNode(node, timelineYear, timelineEnabled) : n));
  }

  function handleNodeDeleted(id: string) {
    setMapNodes((prev) => prev.filter((n) => n.id !== id));
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
    setMapEdges((prev) => prev.filter((e) => e.source_node_id !== id && e.target_node_id !== id));
  }

  function handleEdgeUpdated(edge: MapEdge) {
    setMapEdges((prev) => prev.map((e) => (e.id === edge.id ? edge : e)));
    setEdges((prev) => prev.map((e) => e.id === edge.id ? { ...e, data: { ...(e.data as object), edgeType: edge.edge_type, label: edge.label } } : e));
    setEdgePanel((prev) => ({ ...prev, edge }));
  }

  function handleEdgeDeleted(id: string) {
    setMapEdges((prev) => prev.filter((e) => e.id !== id));
    setEdges((prev) => prev.filter((e) => e.id !== id));
    setEdgeNotes((prev) => prev.filter((n) => n.edge_id !== id));
    setEdgePanel({ open: false, edge: null });
  }

  function handleNoteCreated(note: EdgeNote) {
    setEdgeNotes((prev) => [...prev, note]);
    setEdges((prev) => prev.map((e) => e.id === note.edge_id ? { ...e, data: { ...(e.data as object), noteCount: (((e.data as Record<string, unknown>)?.noteCount as number) ?? 0) + 1 } } : e));
  }

  function handleNoteUpdated(note: EdgeNote) {
    setEdgeNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
  }

  function handleNoteDeleted(id: string) {
    const note = edgeNotes.find((n) => n.id === id);
    setEdgeNotes((prev) => prev.filter((n) => n.id !== id));
    if (note) setEdges((prev) => prev.map((e) => e.id === note.edge_id ? { ...e, data: { ...(e.data as object), noteCount: Math.max(0, (((e.data as Record<string, unknown>)?.noteCount as number) ?? 0) - 1) } } : e));
  }

  const typeCounts = useMemo(() => {
    const counts: Partial<Record<NodeType, number>> = {};
    for (const n of mapNodes) counts[n.type] = (counts[n.type] ?? 0) + 1;
    return counts;
  }, [mapNodes]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <PSpinner size="large" />
          <PText className="mt-4" color="contrast-medium">Harita yükleniyor...</PText>
        </div>
      </div>
    );
  }

  const activeNodes = timelineEnabled && !showTimelineDetails
    ? mapNodes.filter((n) => {
        if (n.year_start === null && n.year_end === null) return false;
        const ys = n.year_start ?? -9999;
        const ye = n.year_end ?? 9999;
        return timelineYear >= ys && timelineYear <= ye;
      })
    : mapNodes;

  return (
    <div className="w-full h-screen flex flex-col bg-canvas">
      {/* Top bar — responsive */}
      <div className="bg-surface border-b border-contrast-low shrink-0">
        <div className="px-fluid-sm py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              className="p-2 rounded-lg bg-surface border border-contrast-low hover:opacity-80 transition-opacity shrink-0"
              onClick={onBack}
              title="Geri"
            >
              <span style={{ fontSize: 16 }}>←</span>
            </button>
            <div className="min-w-0">
              <PHeading size="small" tag="h1" className="truncate">{workspace.name}</PHeading>
              {workspace.description && (
                <PText size="x-small" color="contrast-medium" className="truncate hidden sm:block">{workspace.description}</PText>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink--0">
            {/* Type counts — hidden on mobile */}
            <div className="hidden md:flex items-center gap-1 flex-wrap">
              {ALL_NODE_TYPES.map((t) => {
                const c = typeCounts[t];
                if (!c) return null;
                return <PTag key={t} color="background-base">{NODE_EMOJIS[t]} {c}</PTag>;
              })}
            </div>
            <button
              className="p-2 rounded-lg bg-surface border border-contrast-low hover:opacity-80 transition-opacity"
              onClick={toggleTheme}
              title="Tema değiştir"
            >
              <span style={{ fontSize: 16 }}>{theme === 'light' ? '🌙' : '☀️'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Timeline bar — collapsible, responsive */}
      <div className="bg-surface border-b border-contrast-low shrink-0 px-fluid-sm py-2">
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
            style={{
              background: timelineEnabled ? 'var(--pds-primary)' : 'transparent',
              color: timelineEnabled ? 'var(--pds-background-base)' : 'var(--pds-contrast-medium)',
              border: '1px solid var(--pds-contrast-low)',
              cursor: 'pointer',
            }}
            onClick={() => setTimelineEnabled((p) => !p)}
          >
            📅 <span className="hidden sm:inline">Zaman Çizelgesi</span>
          </button>

          {timelineEnabled && (
            <>
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <input
                  type="range"
                  min={yearRange.min}
                  max={yearRange.max}
                  value={timelineYear}
                  onChange={(e) => setTimelineYear(parseInt(e.target.value, 10))}
                  className="flex-1 min-w-0"
                  style={{ accentColor: 'var(--pds-primary)' }}
                />
                <div
                  className="px-3 sm:px-4 py-1.5 rounded-lg text-base sm:text-lg font-bold shrink-0"
                  style={{
                    background: 'var(--pds-primary)',
                    color: 'var(--pds-background-base)',
                    minWidth: 60,
                    textAlign: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}
                >
                  {timelineYear}
                </div>
              </div>
              <button
                className="px-2 sm:px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
                style={{
                  background: showTimelineDetails ? 'var(--pds-primary)' : 'transparent',
                  color: showTimelineDetails ? 'var(--pds-background-base)' : 'var(--pds-contrast-medium)',
                  border: '1px solid var(--pds-contrast-low)',
                  cursor: 'pointer',
                }}
                onClick={() => setShowTimelineDetails((p) => !p)}
                title="Detay göster/gizle"
              >
                {showTimelineDetails ? '☑️' : '🔲'}
              </button>
              <PText size="x-small" color="contrast-low" className="shrink-0 hidden sm:block">
                {activeNodes.length} aktif
              </PText>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="px-fluid-sm pt-2">
          <PInlineNotification heading="Hata" description={error} state="error" dismissButton onDismiss={() => setError(null)} />
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={onNodeDragStop}
          onNodeDoubleClick={onNodeDoubleClick}
          onEdgeDoubleClick={onEdgeDoubleClick}
          onNodesDelete={onNodesDelete}
          onEdgesDelete={onEdgesDelete}
          onSelectionDragStop={onSelectionDragStop}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={2}
          deleteKeyCode={['Backspace', 'Delete']}
          selectionMode={SelectionMode.Partial}
          multiSelectionKeyCode={['Control', 'Meta']}
          selectionOnDrag={false}
          panOnDrag
          selectionKeyCode={['Control', 'Meta']}
          style={{ background: 'var(--pds-background-shading, #F5F6F9)' }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--pds-contrast-low, #D8D8DB)" />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const mapNode = mapNodes.find((mn) => mn.id === n.id);
              return mapNode ? NODE_COLORS[mapNode.type] : '#6B6D70';
            }}
            style={{ background: 'var(--pds-background-surface, white)', border: '1px solid var(--pds-contrast-low, #D8D8DB)' }}
            className="hidden sm:block"
          />

          {/* Collapsible Add Node Panel */}
          <Panel position="top-right">
            <div className="bg-surface rounded-xl border border-contrast-low shadow-md overflow-hidden" style={{ maxWidth: 220 }}>
              <button
                className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold"
                style={{
                  color: 'var(--pds-primary)',
                  cursor: 'pointer',
                  borderBottom: nodePanelExpanded ? '1px solid var(--pds-contrast-low)' : 'none',
                }}
                onClick={() => setNodePanelExpanded((p) => !p)}
              >
                <span>➕ Node Ekle</span>
                <span style={{ fontSize: 12 }}>{nodePanelExpanded ? '▲' : '▼'}</span>
              </button>
              {nodePanelExpanded && (
                <div className="flex flex-col gap-1 p-2">
                  {ALL_NODE_TYPES.map((t) => (
                    <button
                      key={t}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm font-medium text-left transition-all hover:opacity-90"
                      style={{
                        background: `${NODE_COLORS[t]}15`,
                        color: NODE_COLORS[t],
                        border: `1px solid ${NODE_COLORS[t]}30`,
                        cursor: 'pointer',
                      }}
                      onClick={() => setNodePanel({
                        open: true, node: null, defaultType: t,
                        defaultPos: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
                      })}
                    >
                      <span>{NODE_EMOJIS[t]}</span>
                      <span className="hidden sm:inline">{NODE_LABELS[t]}</span>
                      <span className="sm:hidden">{NODE_EMOJIS[t]}</span>
                    </button>
                  ))}
                  <PDivider />
                  <PText size="x-small" color="contrast-low" className="text-center hidden sm:block">
                    Ok çıkarıp diğerine bağlayın
                  </PText>
                </div>
              )}
            </div>
          </Panel>

          {/* Timeline active nodes detail */}
          {timelineEnabled && showTimelineDetails && activeNodes.length > 0 && (
            <Panel position="top-left">
              <div className="bg-surface rounded-xl border border-contrast-low p-3 shadow-md" style={{ maxWidth: 260 }}>
                <PText size="x-small" color="contrast-medium" className="font-semibold mb-2 uppercase tracking-wide">
                  📅 {timelineYear} - Aktif Node'lar
                </PText>
                <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
                  {activeNodes.map((n) => (
                    <div key={n.id} className="flex items-center gap-2 px-2 py-1 rounded-lg" style={{ background: `${NODE_COLORS[n.type]}10` }}>
                      <span>{NODE_EMOJIS[n.type]}</span>
                      <PText size="x-small" style={{ color: NODE_COLORS[n.type] }}>{n.title}</PText>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          )}
        </ReactFlow>

        {/* Empty state overlay */}
        {mapNodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center bg-surface/90 backdrop-blur-sm rounded-2xl p-6 sm:p-8 border border-contrast-low shadow-lg mx-4">
              <div className="text-4xl mb-3">🗺️</div>
              <PHeading size="small" tag="h2">Harita boş</PHeading>
              <PText color="contrast-medium" className="mt-2 max-w-xs">
                Sağdaki panelden node ekleyerek başlayın. Node'lardan ok çıkarıp diğerine bağlayın.
              </PText>
            </div>
          </div>
        )}
      </div>

      <NodePanel
        open={nodePanel.open}
        workspaceId={workspace.id}
        node={nodePanel.node}
        nodes={mapNodes}
        defaultType={nodePanel.defaultType}
        defaultPos={nodePanel.defaultPos}
        onClose={() => setNodePanel((prev) => ({ ...prev, open: false }))}
        onCreated={handleNodeCreated}
        onUpdated={handleNodeUpdated}
        onDeleted={handleNodeDeleted}
      />

      <EdgePanel
        open={edgePanel.open}
        edge={edgePanel.edge}
        edgeNotes={edgeNotes}
        nodes={mapNodes}
        onClose={() => setEdgePanel({ open: false, edge: null })}
        onEdgeUpdated={handleEdgeUpdated}
        onEdgeDeleted={handleEdgeDeleted}
        onNoteCreated={handleNoteCreated}
        onNoteUpdated={handleNoteUpdated}
        onNoteDeleted={handleNoteDeleted}
      />

      {/* Node detail popup — blurred background */}
      {nodePopup.open && nodePopup.node && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(8px)', background: 'rgba(0,0,0,0.3)' }}
          onClick={() => setNodePopup({ open: false, node: null })}
        >
          <div
            className="bg-surface rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: '0px 8px 40px rgba(0,0,0,0.25)' }}
          >
            {/* Popup header */}
            <div className="px-6 py-4 border-b border-contrast-low flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span style={{ fontSize: 20 }}>{NODE_EMOJIS[nodePopup.node.type] ?? '📝'}</span>
                <PHeading size="small" tag="h2" className="truncate">{nodePopup.node.title}</PHeading>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <PButton
                  variant="secondary"
                  icon="edit"
                  onClick={() => {
                    const n = nodePopup.node;
                    if (!n) return;
                    setNodePopup({ open: false, node: null });
                    setNodePanel({ open: true, node: n, defaultType: n.type, defaultPos: { x: n.pos_x, y: n.pos_y } });
                  }}
                >
                  <span className="hidden sm:inline">Düzenle</span>
                </PButton>
                <button
                  className="p-1.5 rounded hover:bg-contrast-low"
                  onClick={() => setNodePopup({ open: false, node: null })}
                  title="Kapat"
                >
                  <PIcon name="close" color="inherit" />
                </button>
              </div>
            </div>

            {/* Popup body */}
            <div className="px-6 py-4 overflow-y-auto flex-1 flex flex-col gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded"
                  style={{
                    background: `${nodePopup.node.color || NODE_COLORS[nodePopup.node.type] || '#6B6D70'}15`,
                    color: nodePopup.node.color || NODE_COLORS[nodePopup.node.type] || '#6B6D70',
                  }}
                >
                  {NODE_LABELS[nodePopup.node.type] ?? nodePopup.node.type}
                </span>
                {(nodePopup.node.year_start || nodePopup.node.year_end) && (
                  <PTag color="background-surface">
                    {nodePopup.node.year_start ?? '?'}{nodePopup.node.year_end ? ` - ${nodePopup.node.year_end}` : ''}
                  </PTag>
                )}
              </div>

              {nodePopup.node.content ? (
                <PText>{nodePopup.node.content}</PText>
              ) : (
                <PText color="contrast-medium">Bu node'da içerik yok.</PText>
              )}

              {/* Connected edges and their notes */}
              {(() => {
                const connectedEdges = mapEdges.filter(
                  (e) => e.source_node_id === nodePopup.node!.id || e.target_node_id === nodePopup.node!.id
                );
                const connectedNotes = edgeNotes.filter((n) =>
                  connectedEdges.some((e) => e.id === n.edge_id)
                );
                if (connectedEdges.length === 0 && connectedNotes.length === 0) return null;
                return (
                  <>
                    <PDivider />
                    <PHeading size="small" tag="h3">Bağlantılar ve Notlar</PHeading>
                    {connectedEdges.map((e) => {
                      const otherNodeId = e.source_node_id === nodePopup.node!.id ? e.target_node_id : e.source_node_id;
                      const otherNode = mapNodes.find((n) => n.id === otherNodeId);
                      const notes = connectedNotes.filter((n) => n.edge_id === e.id);
                      return (
                        <div key={e.id} className="rounded-lg border border-contrast-low p-3 flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <PIcon name="arrow-right" color="inherit" style={{ width: 14, height: 14 } as React.CSSProperties} />
                            <span className="text-sm font-medium">{otherNode?.title ?? '?'}</span>
                            {e.label && <PTag color="background-surface">{e.label}</PTag>}
                          </div>
                          {notes.map((n) => (
                            <div key={n.id} className="text-xs pl-5" style={{ color: 'var(--pds-contrast-medium, #6B6D70)' }}>
                              {n.content}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
