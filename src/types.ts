export type NodeType = 'state' | 'person' | 'note' | 'source' | 'event' | 'battle' | 'treaty' | 'culture' | 'religion';
export type EdgeType = 'relation' | 'dependency' | 'timeline' | 'conflict' | 'alliance';
export type ThemeMode = 'light' | 'dark';

export interface Workspace {
  id: string;
  name: string;
  description: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface MapNode {
  id: string;
  workspace_id: string;
  user_id: string;
  type: NodeType;
  title: string;
  content: string;
  metadata: Record<string, string>;
  color: string;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  year_start: number | null;
  year_end: number | null;
  parent_node_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MapEdge {
  id: string;
  workspace_id: string;
  user_id: string;
  source_node_id: string;
  target_node_id: string;
  label: string;
  edge_type: EdgeType;
  source_handle?: string | null;
  target_handle?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EdgeNote {
  id: string;
  edge_id: string;
  workspace_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}
