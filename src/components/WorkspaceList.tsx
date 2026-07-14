import { useState, useEffect } from 'react';
import {
  PHeading,
  PButton,
  PText,
  PModal,
  PInputText,
  PTextarea,
  PSpinner,
  PInlineNotification,
  PIcon,
  PTag,
  PDivider,
} from '@porsche-design-system/components-react';
import type { Workspace, MapNode } from '../types';
import { getWorkspaces, createWorkspace, deleteWorkspace, updateWorkspace, getNodes } from '../lib/api';
import { NODE_EMOJIS, NODE_LABELS } from './nodeConfig';

interface Props {
  onSelect: (workspace: Workspace) => void;
}

export default function WorkspaceList({ onSelect }: Props) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Popup state
  const [popupWs, setPopupWs] = useState<Workspace | null>(null);
  const [popupNodes, setPopupNodes] = useState<MapNode[]>([]);
  const [popupLoading, setPopupLoading] = useState(false);

  // Edit state
  const [editingWs, setEditingWs] = useState<Workspace | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkspaces();
      setWorkspaces(data);
    } catch {
      setError('Workspace\'lar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!name.trim()) return;
    try {
      setCreating(true);
      const ws = await createWorkspace(name.trim(), description.trim());
      setWorkspaces((prev) => [ws, ...prev]);
      setShowModal(false);
      setName('');
      setDescription('');
    } catch {
      setError('Workspace oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteWorkspace(id);
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
    } catch {
      setError('Workspace silinemedi.');
    } finally {
      setDeleteId(null);
    }
  }

  async function openPopup(ws: Workspace) {
    setPopupWs(ws);
    setPopupLoading(true);
    try {
      const nodes = await getNodes(ws.id);
      setPopupNodes(nodes);
    } catch {
      setPopupNodes([]);
    } finally {
      setPopupLoading(false);
    }
  }

  function startEdit(ws: Workspace) {
    setEditingWs(ws);
    setEditName(ws.name);
    setEditDesc(ws.description || '');
  }

  async function handleSaveEdit() {
    if (!editingWs || !editName.trim()) return;
    try {
      setEditSaving(true);
      await updateWorkspace(editingWs.id, { name: editName.trim(), description: editDesc.trim() });
      setWorkspaces((prev) => prev.map((w) => w.id === editingWs.id ? { ...w, name: editName.trim(), description: editDesc.trim() } : w));
      setPopupWs((prev) => prev && prev.id === editingWs.id ? { ...prev, name: editName.trim(), description: editDesc.trim() } : prev);
      setEditingWs(null);
    } catch {
      setError('Workspace güncellenemedi.');
    } finally {
      setEditSaving(false);
    }
  }

  const toDelete = workspaces.find((w) => w.id === deleteId);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <div className="bg-surface border-b border-contrast-low sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-fluid-md py-3 sm:py-fluid-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-fluid-sm min-w-0">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #D5001C 0%, #8B0011 100%)' }}
            >
              <PIcon name="globe" color="inherit" style={{ color: 'white', width: '18px', height: '18px' } as React.CSSProperties} />
            </div>
            <PHeading tag="h1" size="medium" className="truncate">KPSS Tarih Haritası</PHeading>
          </div>
          <PButton icon="add" onClick={() => setShowModal(true)} className="shrink-0">
            <span className="hidden sm:inline">Yeni Workspace</span>
            <span className="sm:hidden">Yeni</span>
          </PButton>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-fluid-md py-fluid-lg">
        {error && (
          <div className="mb-fluid-sm">
            <PInlineNotification
              heading="Hata"
              description={error}
              state="error"
              dismissButton
              onDismiss={() => setError(null)}
            />
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-fluid-xl">
            <PSpinner size="large" />
          </div>
        ) : workspaces.length === 0 ? (
          <div className="text-center py-fluid-xl">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-fluid-md"
              style={{ background: 'linear-gradient(135deg, #EEEFF2 0%, #D8D8DB 100%)' }}
            >
              <PIcon name="map" size="large" />
            </div>
            <PHeading size="small" tag="h2">Henüz workspace yok</PHeading>
            <PText color="contrast-medium" className="mt-2">
              İlk workspace'inizi oluşturarak başlayın.
            </PText>
            <div className="mt-fluid-md">
              <PButton icon="add" onClick={() => setShowModal(true)}>
                İlk Workspace'i Oluştur
              </PButton>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-fluid-sm flex items-center gap-2">
              <PTag color="background-surface">{workspaces.length} workspace</PTag>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-fluid-sm">
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className="bg-surface rounded-xl border border-contrast-low p-4 sm:p-fluid-md flex flex-col gap-2 cursor-pointer hover:shadow-md transition-shadow group"
                  style={{ transition: 'box-shadow 0.2s ease' }}
                  onDoubleClick={() => openPopup(ws)}
                  onClick={() => onSelect(ws)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <PHeading size="small" tag="h3" className="leading-tight truncate">{ws.name}</PHeading>
                    <button
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-error-soft text-error shrink-0"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(ws.id); }}
                      title="Sil"
                    >
                      <PIcon name="delete" color="inherit" />
                    </button>
                  </div>
                  <PDivider />
                  <div className="flex items-center justify-between">
                    <PText size="x-small" color="contrast-low">
                      {new Date(ws.created_at).toLocaleDateString('tr-TR')}
                    </PText>
                    <PText size="x-small" color="contrast-medium">
                      Çift tıkla: Detay
                    </PText>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create Modal */}
      <PModal open={showModal} heading="Yeni Workspace" onDismiss={() => { setShowModal(false); setName(''); setDescription(''); }}>
        <div className="flex flex-col gap-fluid-sm">
          <PInputText
            name="workspace-name"
            label="Workspace Adı"
            placeholder="Örn: Osmanlı Dönemi"
            value={name}
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
            required
          />
          <PTextarea
            name="workspace-description"
            label="Açıklama (opsiyonel)"
            placeholder="Bu workspace neyi kapsıyor?"
            value={description}
            onInput={(e) => setDescription((e.target as HTMLTextAreaElement).value)}
            rows={3}
          />
        </div>
        <div slot="footer" className="flex gap-2 justify-end">
          <PButton variant="secondary" onClick={() => { setShowModal(false); setName(''); setDescription(''); }}>
            İptal
          </PButton>
          <PButton
            loading={creating}
            disabled={!name.trim() || creating}
            onClick={handleCreate}
          >
            Oluştur
          </PButton>
        </div>
      </PModal>

      {/* Workspace Detail Popup (blurred background) */}
      {popupWs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(8px)', background: 'rgba(0,0,0,0.3)' }}
          onClick={() => { setPopupWs(null); setPopupNodes([]); }}
        >
          <div
            className="bg-surface rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: '0px 8px 40px rgba(0,0,0,0.25)' }}
          >
            {/* Popup header */}
            <div className="px-6 py-4 border-b border-contrast-low flex items-center justify-between gap-2">
              <PHeading size="small" tag="h2" className="truncate">{popupWs.name}</PHeading>
              <div className="flex items-center gap-2 shrink-0">
                <PButton variant="secondary" icon="edit" onClick={() => startEdit(popupWs)}>
                  <span className="hidden sm:inline">Düzenle</span>
                </PButton>
                <button
                  className="p-1.5 rounded hover:bg-contrast-low"
                  onClick={() => { setPopupWs(null); setPopupNodes([]); }}
                  title="Kapat"
                >
                  <PIcon name="close" color="inherit" />
                </button>
              </div>
            </div>

            {/* Popup body */}
            <div className="px-6 py-4 overflow-y-auto flex-1">
              {popupLoading ? (
                <div className="flex justify-center py-8">
                  <PSpinner />
                </div>
              ) : popupNodes.length === 0 ? (
                <PText color="contrast-medium">Bu workspace'de henüz node yok.</PText>
              ) : (
                <div className="flex flex-col gap-2">
                  {popupNodes.map((node) => (
                    <div key={node.id} className="rounded-lg border border-contrast-low p-3 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 16 }}>{NODE_EMOJIS[node.type] ?? '📝'}</span>
                        <span className="font-semibold text-sm" style={{ color: 'var(--pds-primary, #010205)' }}>
                          {node.title}
                        </span>
                        <PTag color="background-surface" className="ml-auto">{NODE_LABELS[node.type] ?? node.type}</PTag>
                      </div>
                      {node.content && (
                        <PText size="x-small" color="contrast-medium" className="line-clamp-3">
                          {node.content}
                        </PText>
                      )}
                      {(node.year_start || node.year_end) && (
                        <PText size="x-small" color="contrast-low">
                          {node.year_start ?? '?'}{node.year_end ? ` - ${node.year_end}` : ''}
                        </PText>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Popup footer */}
            <div className="px-6 py-3 border-t border-contrast-low flex justify-end">
              <PButton onClick={() => { onSelect(popupWs); setPopupWs(null); setPopupNodes([]); }} icon="arrow-right">
                Haritayı Aç
              </PButton>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <PModal open={!!editingWs} heading="Workspace Düzenle" onDismiss={() => setEditingWs(null)}>
        <div className="flex flex-col gap-fluid-sm">
          <PInputText
            name="edit-workspace-name"
            label="Workspace Adı"
            value={editName}
            onInput={(e) => setEditName((e.target as HTMLInputElement).value)}
            required
          />
          <PTextarea
            name="edit-workspace-description"
            label="Açıklama"
            value={editDesc}
            onInput={(e) => setEditDesc((e.target as HTMLTextAreaElement).value)}
            rows={3}
          />
        </div>
        <div slot="footer" className="flex gap-2 justify-end">
          <PButton variant="secondary" onClick={() => setEditingWs(null)}>
            İptal
          </PButton>
          <PButton loading={editSaving} disabled={!editName.trim() || editSaving} onClick={handleSaveEdit}>
            Kaydet
          </PButton>
        </div>
      </PModal>

      {/* Delete Confirm Modal */}
      <PModal open={!!deleteId} heading="Workspace Sil" onDismiss={() => setDeleteId(null)}>
        <PText>
          <strong>{toDelete?.name}</strong> workspace'ini silmek istediğinizden emin misiniz?
          İçindeki tüm node ve bağlantılar da silinecektir.
        </PText>
        <div slot="footer" className="flex gap-2 justify-end">
          <PButton variant="secondary" onClick={() => setDeleteId(null)}>
            İptal
          </PButton>
          <PButton variant="primary" onClick={() => deleteId && handleDelete(deleteId)}>
            Sil
          </PButton>
        </div>
      </PModal>
    </div>
  );
}
