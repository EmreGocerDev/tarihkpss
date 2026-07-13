import type { NodeType, EdgeType } from '../types';

export const NODE_COLORS: Record<NodeType, string> = {
  state: '#D5001C',
  person: '#0077CC',
  note: '#F5A623',
  source: '#27AE60',
  event: '#9B59B6',
  battle: '#E74C3C',
  treaty: '#3498DB',
  culture: '#E91E63',
  religion: '#FF9800',
};

export const NODE_LABELS: Record<NodeType, string> = {
  state: 'Devlet / Beylik',
  person: 'Kişi',
  note: 'Not',
  source: 'Ana Kaynak',
  event: 'Olay',
  battle: 'Savaş / Çatışma',
  treaty: 'Antlaşma',
  culture: 'Kültür / Sanat',
  religion: 'Din / İnanç',
};

export const NODE_ICONS: Record<NodeType, string> = {
  state: 'globe',
  person: 'user',
  note: 'document',
  source: 'bookmark',
  event: 'calendar',
  battle: 'flag',
  treaty: 'document',
  culture: 'palette',
  religion: 'bookmark',
};

export const NODE_EMOJIS: Record<NodeType, string> = {
  state: '🌍',
  person: '👤',
  note: '📝',
  source: '📚',
  event: '📅',
  battle: '⚔️',
  treaty: '📜',
  culture: '🎨',
  religion: '🕌',
};

export const EDGE_LABELS: Record<EdgeType, string> = {
  relation: 'İlişki',
  dependency: 'Bağımlılık',
  timeline: 'Zaman Çizelgesi',
  conflict: 'Çatışma',
  alliance: 'İttifak',
};

export const EDGE_COLORS: Record<EdgeType, string> = {
  relation: '#6B6D70',
  dependency: '#0077CC',
  timeline: '#27AE60',
  conflict: '#D5001C',
  alliance: '#8B4513',
};

export const ALL_NODE_TYPES: NodeType[] = [
  'state', 'person', 'note', 'source', 'event', 'battle', 'treaty', 'culture', 'religion'
];
