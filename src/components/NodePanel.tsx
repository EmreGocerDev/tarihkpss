import { useState, useEffect } from 'react';
import {
  PFlyout,
  PHeading,
  PButton,
  PInputText,
  PInputNumber,
  PTextarea,
  PSelect,
  PSelectOption,
  PDivider,
  PText,
  PInlineNotification,
  PButtonPure,
} from '@porsche-design-system/components-react';
import type { MapNode, NodeType } from '../types';
import { NODE_LABELS, NODE_COLORS, NODE_EMOJIS, ALL_NODE_TYPES } from './nodeConfig';
import { createNode, updateNode, deleteNode } from '../lib/api';

interface Props {
  open: boolean;
  workspaceId: string;
  node: MapNode | null;
  nodes: MapNode[];
  defaultType?: NodeType;
  defaultPos?: { x: number; y: number };
  onClose: () => void;
  onCreated: (node: MapNode) => void;
  onUpdated: (node: MapNode) => void;
  onDeleted: (id: string) => void;
}

const metadataFields: Record<NodeType, { key: string; label: string; placeholder: string }[]> = {
  state: [
    { key: 'capital', label: 'Başkent', placeholder: 'Örn: Bursa' },
    { key: 'dynasty', label: 'Hanedan', placeholder: 'Örn: Osmanlı Hanedanı' },
  ],
  person: [
    { key: 'role', label: 'Görevi', placeholder: 'Örn: Kurucu Hükümdar' },
    { key: 'origin', label: 'Kökeni', placeholder: 'Örn: Kayı Boyu' },
  ],
  note: [
    { key: 'category', label: 'Kategori', placeholder: 'Örn: Siyasi, Ekonomik...' },
  ],
  source: [
    { key: 'author', label: 'Yazar', placeholder: 'Örn: İbn Haldun' },
    { key: 'type', label: 'Kaynak Türü', placeholder: 'Örn: Kitap, Belge...' },
  ],
  event: [
    { key: 'location', label: 'Mekan', placeholder: 'Örn: İstanbul' },
    { key: 'category', label: 'Kategori', placeholder: 'Örn: Siyasi, Askeri...' },
  ],
  battle: [
    { key: 'location', label: 'Mekan', placeholder: 'Örn: Mohaç' },
    { key: 'result', label: 'Sonuç', placeholder: 'Örn: Zafer, Yenilgi' },
    { key: 'belligerents', label: 'Taraflar', placeholder: 'Örn: Osmanlı vs Bizans' },
  ],
  treaty: [
    { key: 'parties', label: 'Taraflar', placeholder: 'Örn: Osmanlı, Bizans' },
    { key: 'terms', label: 'Maddeler', placeholder: 'Örn: Sınır belirleme' },
  ],
  culture: [
    { key: 'field', label: 'Alan', placeholder: 'Örn: Edebiyat, Mimarlık' },
    { key: 'figures', label: 'Önemli İsimler', placeholder: 'Örn: Mimar Sinan' },
  ],
  religion: [
    { key: 'denomination', label: 'Mezhep/İnanç', placeholder: 'Örn: Sünni, Alevi' },
    { key: 'spread', label: 'Yayılım', placeholder: 'Örn: Anadolu' },
  ],
};

export default function NodePanel({
  open,
  workspaceId,
  node,
  nodes,
  defaultType = 'state',
  defaultPos = { x: 200, y: 200 },
  onClose,
  onCreated,
  onUpdated,
  onDeleted,
}: Props) {
  const isEdit = !!node;
  const [type, setType] = useState<NodeType>(defaultType);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [metadata, setMetadata] = useState<Record<string, string>>({});
  const [parentId, setParentId] = useState<string>('');
  const [yearStart, setYearStart] = useState<string>('');
  const [yearEnd, setYearEnd] = useState<string>('');
  const [width, setWidth] = useState<string>('200');
  const [height, setHeight] = useState<string>('120');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    if (open) {
      if (node) {
        setType(node.type);
        setTitle(node.title);
        setContent(node.content);
        setMetadata(node.metadata ?? {});
        setParentId(node.parent_node_id ?? '');
        setYearStart(node.year_start?.toString() ?? '');
        setYearEnd(node.year_end?.toString() ?? '');
        setWidth(node.width?.toString() ?? '200');
        setHeight(node.height?.toString() ?? '120');
      } else {
        setType(defaultType);
        setTitle('');
        setContent('');
        setMetadata({});
        setParentId('');
        setYearStart('');
        setYearEnd('');
        setWidth('200');
        setHeight('120');
      }
      setError(null);
      setShowDelete(false);
    }
  }, [open, node, defaultType]);

  function setMeta(key: string, val: string) {
    setMetadata((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSave() {
    if (!title.trim()) { setError('Başlık zorunludur.'); return; }
    try {
      setSaving(true);
      setError(null);
      const ys = yearStart.trim() ? parseInt(yearStart, 10) : null;
      const ye = yearEnd.trim() ? parseInt(yearEnd, 10) : null;
      const w = parseInt(width, 10) || 200;
      const h = parseInt(height, 10) || 120;

      if (isEdit && node) {
        await updateNode(node.id, {
          type,
          title: title.trim(),
          content: content.trim(),
          metadata,
          parent_node_id: parentId || null,
          year_start: ys,
          year_end: ye,
          width: w,
          height: h,
        });
        onUpdated({ ...node, type, title: title.trim(), content: content.trim(), metadata, parent_node_id: parentId || null, year_start: ys, year_end: ye, width: w, height: h });
      } else {
        const created = await createNode(
          workspaceId, type, title.trim(), content.trim(), metadata,
          NODE_COLORS[type], defaultPos.x, defaultPos.y, w, h, ys, ye, parentId || null
        );
        onCreated(created);
      }
      onClose();
    } catch {
      setError('Kaydedilemedi, lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!node) return;
    try {
      setSaving(true);
      await deleteNode(node.id);
      onDeleted(node.id);
      onClose();
    } catch {
      setError('Silinemedi.');
    } finally {
      setSaving(false);
    }
  }

  const color = NODE_COLORS[type];
  const fields = metadataFields[type] ?? [];
  const parentOptions = nodes.filter((n) => n.id !== node?.id && n.type === 'note');

  return (
    <PFlyout open={open} position="end" onDismiss={onClose}>
      <div slot="header">
        <PHeading size="medium" tag="h2">
          {isEdit ? 'Node Düzenle' : 'Yeni Node Ekle'}
        </PHeading>
      </div>

      <div className="flex flex-col gap-fluid-sm">
        {error && (
          <PInlineNotification heading="Hata" description={error} state="error" dismissButton onDismiss={() => setError(null)} />
        )}

        {/* Type selector */}
        <div>
          <PText size="x-small" color="contrast-medium" className="mb-2 font-medium">Node Türü</PText>
          <div className="flex flex-wrap gap-2">
            {ALL_NODE_TYPES.map((t) => (
              <button
                key={t}
                className="px-3 py-1.5 rounded-full text-sm font-medium transition-all"
                style={{
                  background: type === t ? NODE_COLORS[t] : `${NODE_COLORS[t]}15`,
                  color: type === t ? 'white' : NODE_COLORS[t],
                  border: `1.5px solid ${NODE_COLORS[t]}`,
                  cursor: 'pointer',
                }}
                onClick={() => { setType(t); setMetadata({}); }}
              >
                {NODE_EMOJIS[t]} {NODE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        <PDivider />

        <PInputText
          name="node-title"
          label="Başlık"
          placeholder="Örn: Osmanlı Devleti"
          value={title}
          onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
          required
        />

        <PTextarea
          name="node-content"
          label="Açıklama / İçerik"
          placeholder="Detaylı bilgi girin..."
          value={content}
          onInput={(e) => setContent((e.target as HTMLTextAreaElement).value)}
          rows={4}
        />

        {/* Timeline years */}
        <PDivider />
        <PText size="x-small" color="contrast-medium" className="font-medium">Zaman Çizelgesi (opsiyonel)</PText>
        <div className="grid grid-cols-2 gap-2">
          <PInputNumber
            name="node-year-start"
            label="Başlangıç Yılı"
            placeholder="Örn: 1299"
            value={yearStart}
            onInput={(e) => setYearStart((e.target as HTMLInputElement).value)}
          />
          <PInputNumber
            name="node-year-end"
            label="Bitiş Yılı"
            placeholder="Örn: 1922"
            value={yearEnd}
            onInput={(e) => setYearEnd((e.target as HTMLInputElement).value)}
          />
        </div>

        {/* Size */}
        <PDivider />
        <PText size="x-small" color="contrast-medium" className="font-medium">Node Boyutu</PText>
        <div className="grid grid-cols-2 gap-2">
          <PInputNumber
            name="node-width"
            label="Genişlik (px)"
            placeholder="200"
            value={width}
            onInput={(e) => setWidth((e.target as HTMLInputElement).value)}
          />
          <PInputNumber
            name="node-height"
            label="Yükseklik (px)"
            placeholder="120"
            value={height}
            onInput={(e) => setHeight((e.target as HTMLInputElement).value)}
          />
        </div>

        {fields.length > 0 && (
          <>
            <PDivider />
            <PText size="x-small" color="contrast-medium" className="font-medium">Ek Bilgiler</PText>
            {fields.map((f) => (
              <PInputText
                key={f.key}
                name={`meta-${f.key}`}
                label={f.label}
                placeholder={f.placeholder}
                value={metadata[f.key] ?? ''}
                onInput={(e) => setMeta(f.key, (e.target as HTMLInputElement).value)}
              />
            ))}
          </>
        )}

        {type === 'note' && parentOptions.length > 0 && (
          <>
            <PDivider />
            <PSelect
              name="parent-node"
              label="Üst Not (opsiyonel)"
              value={parentId}
              onUpdate={(e) => setParentId((e as CustomEvent<{ value: string }>).detail.value)}
            >
              <PSelectOption value="">Yok</PSelectOption>
              {parentOptions.map((n) => (
                <PSelectOption key={n.id} value={n.id}>{n.title}</PSelectOption>
              ))}
            </PSelect>
          </>
        )}

        {/* Color preview */}
        <div className="rounded-lg px-3 py-2 flex items-center gap-2" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
          <div className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
          <PText size="x-small" style={{ color }}>{NODE_EMOJIS[type]} {NODE_LABELS[type]}</PText>
        </div>

        {isEdit && (
          <>
            <PDivider />
            {!showDelete ? (
              <PButtonPure icon="delete" onClick={() => setShowDelete(true)}>Bu node'u sil</PButtonPure>
            ) : (
              <div className="flex flex-col gap-2">
                <PText size="x-small" color="contrast-medium">Bu node ve ona bağlı tüm bağlantılar silinecek. Emin misiniz?</PText>
                <div className="flex gap-2">
                  <PButton variant="secondary" onClick={() => setShowDelete(false)}>İptal</PButton>
                  <PButton loading={saving} onClick={handleDelete}>Sil</PButton>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div slot="footer" className="flex gap-2 justify-end">
        <PButton variant="secondary" onClick={onClose}>İptal</PButton>
        <PButton loading={saving} disabled={!title.trim() || saving} onClick={handleSave}>
          {isEdit ? 'Güncelle' : 'Oluştur'}
        </PButton>
      </div>
    </PFlyout>
  );
}
