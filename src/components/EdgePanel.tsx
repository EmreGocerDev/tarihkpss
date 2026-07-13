import { useState, useEffect } from 'react';
import {
  PFlyout,
  PHeading,
  PButton,
  PInputText,
  PTextarea,
  PDivider,
  PText,
  PInlineNotification,
  PButtonPure,
  PTag,
} from '@porsche-design-system/components-react';
import type { MapEdge, EdgeNote, EdgeType, MapNode } from '../types';
import { EDGE_LABELS, EDGE_COLORS } from './nodeConfig';
import {
  updateEdge,
  deleteEdge,
  createEdgeNote,
  updateEdgeNote,
  deleteEdgeNote,
} from '../lib/api';

interface Props {
  open: boolean;
  edge: MapEdge | null;
  edgeNotes: EdgeNote[];
  nodes: MapNode[];
  onClose: () => void;
  onEdgeUpdated: (edge: MapEdge) => void;
  onEdgeDeleted: (id: string) => void;
  onNoteCreated: (note: EdgeNote) => void;
  onNoteUpdated: (note: EdgeNote) => void;
  onNoteDeleted: (id: string) => void;
}

const edgeTypes: EdgeType[] = ['relation', 'dependency', 'timeline', 'conflict', 'alliance'];

export default function EdgePanel({
  open,
  edge,
  edgeNotes,
  nodes,
  onClose,
  onEdgeUpdated,
  onEdgeDeleted,
  onNoteCreated,
  onNoteUpdated,
  onNoteDeleted,
}: Props) {
  const [label, setLabel] = useState('');
  const [edgeType, setEdgeType] = useState<EdgeType>('relation');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [editNoteId, setEditNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');

  useEffect(() => {
    if (open && edge) {
      setLabel(edge.label);
      setEdgeType(edge.edge_type);
      setError(null);
      setShowDelete(false);
      setNewNote('');
      setEditNoteId(null);
    }
  }, [open, edge]);

  const thisNotes = edgeNotes.filter((n) => n.edge_id === edge?.id);
  const sourceNode = nodes.find((n) => n.id === edge?.source_node_id);
  const targetNode = nodes.find((n) => n.id === edge?.target_node_id);

  async function handleSave() {
    if (!edge) return;
    try {
      setSaving(true);
      await updateEdge(edge.id, { label, edge_type: edgeType });
      onEdgeUpdated({ ...edge, label, edge_type: edgeType });
    } catch {
      setError('Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!edge) return;
    try {
      setSaving(true);
      await deleteEdge(edge.id);
      onEdgeDeleted(edge.id);
      onClose();
    } catch {
      setError('Silinemedi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote() {
    if (!edge || !newNote.trim()) return;
    try {
      setAddingNote(true);
      const note = await createEdgeNote(edge.id, edge.workspace_id, newNote.trim());
      onNoteCreated(note);
      setNewNote('');
    } catch {
      setError('Not eklenemedi.');
    } finally {
      setAddingNote(false);
    }
  }

  async function handleUpdateNote() {
    if (!editNoteId || !editNoteText.trim()) return;
    try {
      await updateEdgeNote(editNoteId, editNoteText.trim());
      const found = thisNotes.find((n) => n.id === editNoteId);
      if (found) onNoteUpdated({ ...found, content: editNoteText.trim() });
      setEditNoteId(null);
    } catch {
      setError('Not güncellenemedi.');
    }
  }

  async function handleDeleteNote(id: string) {
    try {
      await deleteEdgeNote(id);
      onNoteDeleted(id);
    } catch {
      setError('Not silinemedi.');
    }
  }

  if (!edge) return null;

  const color = EDGE_COLORS[edgeType];

  return (
    <PFlyout open={open} position="end" onDismiss={onClose}>
      <div slot="header">
        <PHeading size="medium" tag="h2">Bağlantı Detayları</PHeading>
      </div>

      <div className="flex flex-col gap-fluid-sm">
        {error && (
          <PInlineNotification
            heading="Hata"
            description={error}
            state="error"
            dismissButton
            onDismiss={() => setError(null)}
          />
        )}

        {/* Connection info */}
        <div className="rounded-lg p-3 flex flex-col gap-2" style={{ background: '#EEEFF2' }}>
          <PText size="x-small" color="contrast-medium" className="font-medium">Bağlantı</PText>
          <div className="flex items-center gap-2 flex-wrap">
            <PTag>{sourceNode?.title ?? 'Bilinmeyen'}</PTag>
            <span style={{ color: '#6B6D70', fontSize: 12 }}>→</span>
            <PTag>{targetNode?.title ?? 'Bilinmeyen'}</PTag>
          </div>
        </div>

        <PDivider />

        {/* Edge type */}
        <div>
          <PText size="x-small" color="contrast-medium" className="mb-2 font-medium">Bağlantı Türü</PText>
          <div className="flex flex-wrap gap-2">
            {edgeTypes.map((t) => (
              <button
                key={t}
                className="px-3 py-1.5 rounded-full text-sm font-medium transition-all"
                style={{
                  background: edgeType === t ? EDGE_COLORS[t] : `${EDGE_COLORS[t]}15`,
                  color: edgeType === t ? 'white' : EDGE_COLORS[t],
                  border: `1.5px solid ${EDGE_COLORS[t]}`,
                  cursor: 'pointer',
                }}
                onClick={() => setEdgeType(t)}
              >
                {EDGE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        <PInputText
          name="edge-label"
          label="Bağlantı Etiketi (opsiyonel)"
          placeholder="Örn: savaştı, kurdu, fetih..."
          value={label}
          onInput={(e) => setLabel((e.target as HTMLInputElement).value)}
        />

        <div className="flex justify-end">
          <PButton loading={saving} onClick={handleSave}>
            Bağlantıyı Güncelle
          </PButton>
        </div>

        <PDivider />

        {/* Edge Notes */}
        <div className="flex items-center justify-between">
          <PHeading size="small" tag="h3">Bağlantı Notları</PHeading>
          <PTag color="background-surface">{thisNotes.length} not</PTag>
        </div>

        <div className="flex flex-col gap-2">
          {thisNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-lg p-3 border"
              style={{ borderColor: `${color}30`, background: `${color}08` }}
            >
              {editNoteId === note.id ? (
                <div className="flex flex-col gap-2">
                  <PTextarea
                    name="edit-note"
                    value={editNoteText}
                    onInput={(e) => setEditNoteText((e.target as HTMLTextAreaElement).value)}
                    rows={3}
                    label="Notu Düzenle"
                  />
                  <div className="flex gap-2">
                    <PButton onClick={handleUpdateNote}>Kaydet</PButton>
                    <PButton variant="secondary" onClick={() => setEditNoteId(null)}>İptal</PButton>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <PText size="x-small" style={{ flex: 1, whiteSpace: 'pre-wrap' }}>{note.content}</PText>
                  <div className="flex gap-1 shrink-0">
                    <button
                      className="p-1 rounded hover:bg-black/10 transition-colors"
                      onClick={() => { setEditNoteId(note.id); setEditNoteText(note.content); }}
                      title="Düzenle"
                    >
                      <span style={{ fontSize: 12 }}>✏️</span>
                    </button>
                    <button
                      className="p-1 rounded hover:bg-error-soft transition-colors"
                      onClick={() => handleDeleteNote(note.id)}
                      title="Sil"
                    >
                      <span style={{ fontSize: 12 }}>🗑️</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add note */}
        <div className="flex flex-col gap-2 rounded-lg p-3" style={{ background: '#EEEFF2' }}>
          <PTextarea
            name="new-note"
            label="Yeni Not Ekle"
            placeholder="Bu bağlantıya dair not ekleyin..."
            value={newNote}
            onInput={(e) => setNewNote((e.target as HTMLTextAreaElement).value)}
            rows={3}
          />
          <div className="flex justify-end">
            <PButton loading={addingNote} disabled={!newNote.trim() || addingNote} onClick={handleAddNote}>
              Not Ekle
            </PButton>
          </div>
        </div>

        <PDivider />

        {/* Delete edge */}
        {!showDelete ? (
          <PButtonPure icon="delete" onClick={() => setShowDelete(true)}>
            Bu bağlantıyı sil
          </PButtonPure>
        ) : (
          <div className="flex flex-col gap-2">
            <PText size="x-small" color="contrast-medium">
              Bu bağlantı ve üzerindeki tüm notlar silinecek. Emin misiniz?
            </PText>
            <div className="flex gap-2">
              <PButton variant="secondary" onClick={() => setShowDelete(false)}>İptal</PButton>
              <PButton loading={saving} onClick={handleDelete}>Sil</PButton>
            </div>
          </div>
        )}
      </div>
    </PFlyout>
  );
}
