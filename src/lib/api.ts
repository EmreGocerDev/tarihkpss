import { supabase } from './supabase';
import type { Workspace, MapNode, MapEdge, EdgeNote, NodeType, EdgeType } from '../types';

// Auth
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

// Workspaces
export async function getWorkspaces(): Promise<Workspace[]> {
  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createWorkspace(name: string, description: string): Promise<Workspace> {
  const { data, error } = await supabase
    .from('workspaces')
    .insert({ name, description })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateWorkspace(id: string, fields: Partial<Pick<Workspace, 'name' | 'description'>>): Promise<void> {
  const { error } = await supabase.from('workspaces').update(fields).eq('id', id);
  if (error) throw error;
}

export async function deleteWorkspace(id: string): Promise<void> {
  const { error } = await supabase.from('workspaces').delete().eq('id', id);
  if (error) throw error;
}

// Nodes
export async function getNodes(workspaceId: string): Promise<MapNode[]> {
  const { data, error } = await supabase
    .from('nodes')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createNode(
  workspaceId: string,
  type: NodeType,
  title: string,
  content: string,
  metadata: Record<string, string>,
  color: string,
  posX: number,
  posY: number,
  width: number,
  height: number,
  yearStart: number | null,
  yearEnd: number | null,
  parentNodeId?: string | null
): Promise<MapNode> {
  const { data, error } = await supabase
    .from('nodes')
    .insert({
      workspace_id: workspaceId,
      type,
      title,
      content,
      metadata,
      color,
      pos_x: posX,
      pos_y: posY,
      width,
      height,
      year_start: yearStart,
      year_end: yearEnd,
      parent_node_id: parentNodeId ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateNode(id: string, fields: Partial<Omit<MapNode, 'id' | 'workspace_id' | 'user_id' | 'created_at' | 'updated_at'>>): Promise<void> {
  const { error } = await supabase.from('nodes').update(fields).eq('id', id);
  if (error) throw error;
}

export async function deleteNode(id: string): Promise<void> {
  const { error } = await supabase.from('nodes').delete().eq('id', id);
  if (error) throw error;
}

// Edges
export async function getEdges(workspaceId: string): Promise<MapEdge[]> {
  const { data, error } = await supabase
    .from('edges')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createEdge(
  workspaceId: string,
  sourceNodeId: string,
  targetNodeId: string,
  label: string,
  edgeType: EdgeType,
  sourceHandle?: string | null,
  targetHandle?: string | null,
): Promise<MapEdge> {
  const { data, error } = await supabase
    .from('edges')
    .insert({
      workspace_id: workspaceId,
      source_node_id: sourceNodeId,
      target_node_id: targetNodeId,
      label,
      edge_type: edgeType,
      source_handle: sourceHandle ?? null,
      target_handle: targetHandle ?? 'tt',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateEdge(id: string, fields: Partial<Pick<MapEdge, 'label' | 'edge_type'>>): Promise<void> {
  const { error } = await supabase.from('edges').update(fields).eq('id', id);
  if (error) throw error;
}

export async function deleteEdge(id: string): Promise<void> {
  const { error } = await supabase.from('edges').delete().eq('id', id);
  if (error) throw error;
}

// Edge Notes
export async function getEdgeNotes(workspaceId: string): Promise<EdgeNote[]> {
  const { data, error } = await supabase
    .from('edge_notes')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createEdgeNote(edgeId: string, workspaceId: string, content: string): Promise<EdgeNote> {
  const { data, error } = await supabase
    .from('edge_notes')
    .insert({ edge_id: edgeId, workspace_id: workspaceId, content })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateEdgeNote(id: string, content: string): Promise<void> {
  const { error } = await supabase.from('edge_notes').update({ content }).eq('id', id);
  if (error) throw error;
}

export async function deleteEdgeNote(id: string): Promise<void> {
  const { error } = await supabase.from('edge_notes').delete().eq('id', id);
  if (error) throw error;
}
