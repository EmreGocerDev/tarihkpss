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
} from '@porsche-design-system/components-react';
import type { Workspace, MapNode, MapEdge, EdgeNote, NodeType } from '../types';
import { getNodes, getEdges, getEdgeNotes, updateNode, createEdge } from '../lib/api';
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

  const [previewNode, setPreviewNode] = useState<MapNode | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);

  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewOpenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadAll();
    return () => {
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
      if (previewOpenTimeoutRef.current) clearTimeout(previewOpenTimeoutRef.current);
      if (previewCloseTimeoutRef.current) clearTimeout(previewCloseTimeoutRef.current);
    };
  }, [workspace.id]);

  function clearPreviewTimers() {
    if (previewOpenTimeoutRef.current) {
      clearTimeout(previewOpenTimeoutRef.current);
      previewOpenTimeoutRef.current = null;
    }
    if (previewCloseTimeoutRef.current) {
      clearTimeout(previewCloseTimeoutRef.current);
      previewCloseTimeoutRef.current = null;
    }
  }

  function openNodePreview(node: MapNode) {
    clearPreviewTimers();
    setPreviewNode(node);
    previewOpenTimeoutRef.current = setTimeout(() => {
      setPreviewVisible(true);
      previewOpenTimeoutRef.current = null;
    }, 16);
  }

  function closeNodePreview() {
    clearPreviewTimers();
    setPreviewVisible(false);
    previewCloseTimeoutRef.current = setTimeout(() => {
      setPreviewNode(null);
      previewCloseTimeoutRef.current = null;
    }, 180);
  }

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

  useEffect(() => {
    if (!previewNode) return;
    const next = mapNodes.find((n) => n.id === previewNode.id);
    if (next && next !== previewNode) {
      setPreviewNode(next);
    }
  }, [mapNodes, previewNode]);

  async function loadAll() {
    try {
      setLoading(true);
      const [ns, es, ens] = await Promise.all([
        getNodes(workspace.id), getEdges(workspace.id), getEdgeNotes(workspace.id),
      ]);
      setMapNodes(ns); setMapEdges(es); setEdgeNotes(ens);
      setNodes(ns.map((n) => toFlowNode(n, timelineYear, timelineEnabled)));
      setEdges(es.map((e) => toFlowEdge(e, ens.filter((en) => en.edge_id === e.id).length, handleEdgeClick)));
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
        const created = await createEdge(workspace.id, connection.source, connection.target, '', 'relation');
        setMapEdges((prev) => [...prev, created]);
        setEdges((prev) => addEdge(toFlowEdge(created, 0, handleEdgeClick, connection.sourceHandle, connection.targetHandle), prev));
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

  const onNodeDragStart = useCallback(() => {
    clearPreviewTimers();
  }, []);

  const onNodeClick = useCallback(
    () => {
      clearPreviewTimers();
    },
    []
  );

  const onNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      clearPreviewTimers();
      const mapNode = mapNodes.find((n) => n.id === node.id);
      if (mapNode) {
        openNodePreview(mapNode);
      }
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
    setPreviewNode((prev) => (prev?.id === node.id ? node : prev));
  }

  function handleNodeDeleted(id: string) {
    setMapNodes((prev) => prev.filter((n) => n.id !== id));
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
    setMapEdges((prev) => prev.filter((e) => e.source_node_id !== id && e.target_node_id !== id));
    if (previewNode?.id === id) {
      closeNodePreview();
    } else {
      setPreviewNode((prev) => (prev?.id === id ? null : prev));
    }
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
          onNodeClick={onNodeClick}
          onNodeDragStart={onNodeDragStart}
          onNodeDragStop={onNodeDragStop}
          onNodeDoubleClick={onNodeDoubleClick}
          onPaneClick={closeNodePreview}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={2}
          deleteKeyCode={null}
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

        {previewNode && (
          <div
            className="absolute inset-0 z-20 flex items-start justify-center px-4 pt-6 sm:pt-10 pointer-events-auto"
            onClick={closeNodePreview}
            style={{
              background: previewVisible ? 'rgba(0, 0, 0, 0.10)' : 'rgba(0, 0, 0, 0)',
              backdropFilter: previewVisible ? 'blur(4px)' : 'blur(0px)',
              transition: 'background 180ms ease, backdrop-filter 180ms ease',
            }}
          >
            <div
              className="pointer-events-auto w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden"
              onClick={(event) => event.stopPropagation()}
              style={{
                borderColor: `${NODE_COLORS[previewNode.type]}40`,
                background: 'var(--pds-background-surface, white)',
                opacity: previewVisible ? 1 : 0,
                transform: previewVisible ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.96)',
                transition: 'opacity 180ms ease, transform 180ms ease, box-shadow 180ms ease',
              }}
            >
              <div className="px-4 py-3 flex items-center gap-3" style={{ background: NODE_COLORS[previewNode.type] }}>
                <span style={{ fontSize: 18 }}>{NODE_EMOJIS[previewNode.type]}</span>
                <div className="min-w-0">
                  <PHeading size="x-small" tag="h3" className="truncate" style={{ color: 'white' }}>
                    {previewNode.title}
                  </PHeading>
                  <PText size="x-small" style={{ color: 'rgba(255,255,255,0.88)' }}>
                    {NODE_LABELS[previewNode.type]}
                  </PText>
                </div>
              </div>

              <div className="p-4 flex flex-col gap-3">
                {previewNode.content ? (
                  <PText size="small" style={{ whiteSpace: 'pre-wrap' }}>
                    {previewNode.content}
                  </PText>
                ) : (
                  <PText size="small" color="contrast-medium">
                    Bu node için açıklama girilmemiş.
                  </PText>
                )}

                {Object.entries(previewNode.metadata ?? {}).filter(([, value]) => value.trim()).length > 0 && (
                  <div className="flex flex-col gap-2">
                    <PText size="x-small" color="contrast-medium" className="font-semibold uppercase tracking-wide">
                      Ek Bilgiler
                    </PText>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(previewNode.metadata)
                        .filter(([, value]) => value.trim())
                        .map(([key, value]) => (
                          <PTag key={key} color="background-base">
                            {key}: {value}
                          </PTag>
                        ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <PText size="x-small" color="contrast-medium">
                    Tek tık önizleme, çift tık düzenleme
                  </PText>
                  <div className="flex gap-2">
                    <PButton variant="secondary" onClick={closeNodePreview}>
                      Kapat
                    </PButton>
                    <PButton
                      onClick={() => {
                        setNodePanel({
                          open: true,
                          node: previewNode,
                          defaultType: previewNode.type,
                          defaultPos: { x: previewNode.pos_x, y: previewNode.pos_y },
                        });
                        closeNodePreview();
                      }}
                    >
                      Düzenle
                    </PButton>
                  </div>
                </div>
              </div>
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
    </div>
  );
}
