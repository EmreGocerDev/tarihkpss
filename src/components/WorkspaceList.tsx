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
import type { Workspace } from '../types';
import { getWorkspaces, createWorkspace, deleteWorkspace } from '../lib/api';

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

  const toDelete = workspaces.find((w) => w.id === deleteId);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <div className="bg-surface border-b border-contrast-low">
        <div className="max-w-5xl mx-auto px-fluid-md py-fluid-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-fluid-sm min-w-0">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #D5001C 0%, #8B0011 100%)' }}
            >
              <PIcon name="globe" color="inherit" style={{ color: 'white', width: '18px', height: '18px' } as React.CSSProperties} />
            </div>
            <div className="min-w-0">
              <PHeading tag="h1" size="medium" className="truncate">KPSS Tarih Haritası</PHeading>
              <PText size="x-small" color="contrast-medium" className="hidden sm:block">Bağlantılı öğrenme sistemi</PText>
            </div>
          </div>
          <PButton icon="add" onClick={() => setShowModal(true)} className="shrink-0">
            <span className="hidden sm:inline">Yeni Workspace</span>
            <span className="sm:hidden">Yeni</span>
          </PButton>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-fluid-md py-fluid-lg">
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
                  className="bg-surface rounded-xl border border-contrast-low p-fluid-md flex flex-col gap-3 cursor-pointer hover:shadow-md transition-shadow group"
                  style={{ transition: 'box-shadow 0.2s ease' }}
                  onClick={() => onSelect(ws)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: 'linear-gradient(135deg, #D5001C 0%, #8B0011 100%)' }}
                      >
                        <PIcon name="map" color="inherit" style={{ color: 'white', width: '16px', height: '16px' } as React.CSSProperties} />
                      </div>
                      <PHeading size="small" tag="h3" className="leading-tight">{ws.name}</PHeading>
                    </div>
                    <button
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-error-soft text-error"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(ws.id); }}
                      title="Sil"
                    >
                      <PIcon name="delete" color="inherit" />
                    </button>
                  </div>
                  {ws.description && (
                    <PText size="x-small" color="contrast-medium" className="line-clamp-2">
                      {ws.description}
                    </PText>
                  )}
                  <PDivider />
                  <div className="flex items-center justify-between">
                    <PText size="x-small" color="contrast-low">
                      {new Date(ws.created_at).toLocaleDateString('tr-TR')}
                    </PText>
                    <PButton
                      variant="secondary"
                      icon="arrow-right"
                      onClick={() => onSelect(ws)}
                    >
                      Aç
                    </PButton>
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
