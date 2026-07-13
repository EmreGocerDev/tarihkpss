/*
# KPSS Tarih Bağlantı Haritası - Ana Schema

## Genel Bakış
KPSS tarih çalışması için interaktif bağlantı haritası (mind map / graph) sistemi.
Kullanıcılar workspace oluşturabilir, farklı türde node'lar ekleyebilir ve bunları bağlayabilir.

## Yeni Tablolar

### 1. `workspaces`
- `id` (uuid, primary key)
- `name` (text) — workspace adı (örn. "Osmanlı Dönemi", "İlk Türk Devletleri")
- `description` (text) — açıklama
- `created_at` (timestamp)
- `updated_at` (timestamp)

### 2. `nodes`
Node türleri: 'state' (devlet/beylik), 'person' (kişi), 'note' (not), 'source' (ana kaynak)
- `id` (uuid, primary key)
- `workspace_id` (uuid, FK → workspaces)
- `type` (text) — 'state' | 'person' | 'note' | 'source'
- `title` (text) — node başlığı
- `content` (text) — içerik / açıklama
- `metadata` (jsonb) — türe özgü ek bilgiler (kuruluş yılı, ölüm tarihi vb.)
- `color` (text) — node rengi
- `pos_x` (float) — canvas X konumu
- `pos_y` (float) — canvas Y konumu
- `parent_node_id` (uuid, nullable, FK → nodes) — bir nota bağlı alt not için
- `created_at` (timestamp)
- `updated_at` (timestamp)

### 3. `edges`
Node'lar arası bağlantılar
- `id` (uuid, primary key)
- `workspace_id` (uuid, FK → workspaces)
- `source_node_id` (uuid, FK → nodes)
- `target_node_id` (uuid, FK → nodes)
- `label` (text) — bağlantı etiketi (örn. "savaştı", "kurdu", "fetih")
- `edge_type` (text) — 'relation' | 'dependency' | 'timeline' | 'conflict' | 'alliance'
- `created_at` (timestamp)
- `updated_at` (timestamp)

### 4. `edge_notes`
Bağlantı (edge) üzerindeki notlar
- `id` (uuid, primary key)
- `edge_id` (uuid, FK → edges)
- `workspace_id` (uuid, FK → workspaces)
- `content` (text)
- `created_at` (timestamp)
- `updated_at` (timestamp)

## Güvenlik
- Tüm tablolarda RLS aktif
- Uygulama oturumsuz (no-auth) çalışacak → anon + authenticated her iki role CRUD yetkisi
- Tek kullanıcılı (single-tenant) yapı, user_id yok

## Önemli Notlar
1. node'lar birbirine hem edge hem parent_node_id üzerinden bağlanabilir
2. edge_notes sayesinde iki node arasındaki bağlantıya not eklenebilir
3. pos_x/pos_y canvas konumunu saklar, her kayıtta güncellenir
*/

-- WORKSPACES
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_workspaces" ON workspaces;
CREATE POLICY "anon_select_workspaces" ON workspaces FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_workspaces" ON workspaces;
CREATE POLICY "anon_insert_workspaces" ON workspaces FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_workspaces" ON workspaces;
CREATE POLICY "anon_update_workspaces" ON workspaces FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_workspaces" ON workspaces;
CREATE POLICY "anon_delete_workspaces" ON workspaces FOR DELETE TO anon, authenticated USING (true);

-- NODES
CREATE TABLE IF NOT EXISTS nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('state', 'person', 'note', 'source')),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}',
  color text NOT NULL DEFAULT '#010205',
  pos_x float NOT NULL DEFAULT 0,
  pos_y float NOT NULL DEFAULT 0,
  parent_node_id uuid REFERENCES nodes(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS nodes_workspace_idx ON nodes(workspace_id);
CREATE INDEX IF NOT EXISTS nodes_parent_idx ON nodes(parent_node_id);

ALTER TABLE nodes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_nodes" ON nodes;
CREATE POLICY "anon_select_nodes" ON nodes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_nodes" ON nodes;
CREATE POLICY "anon_insert_nodes" ON nodes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_nodes" ON nodes;
CREATE POLICY "anon_update_nodes" ON nodes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_nodes" ON nodes;
CREATE POLICY "anon_delete_nodes" ON nodes FOR DELETE TO anon, authenticated USING (true);

-- EDGES
CREATE TABLE IF NOT EXISTS edges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_node_id uuid NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  target_node_id uuid NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT '',
  edge_type text NOT NULL DEFAULT 'relation' CHECK (edge_type IN ('relation', 'dependency', 'timeline', 'conflict', 'alliance')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS edges_workspace_idx ON edges(workspace_id);
CREATE INDEX IF NOT EXISTS edges_source_idx ON edges(source_node_id);
CREATE INDEX IF NOT EXISTS edges_target_idx ON edges(target_node_id);

ALTER TABLE edges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_edges" ON edges;
CREATE POLICY "anon_select_edges" ON edges FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_edges" ON edges;
CREATE POLICY "anon_insert_edges" ON edges FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_edges" ON edges;
CREATE POLICY "anon_update_edges" ON edges FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_edges" ON edges;
CREATE POLICY "anon_delete_edges" ON edges FOR DELETE TO anon, authenticated USING (true);

-- EDGE NOTES
CREATE TABLE IF NOT EXISTS edge_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edge_id uuid NOT NULL REFERENCES edges(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS edge_notes_edge_idx ON edge_notes(edge_id);
CREATE INDEX IF NOT EXISTS edge_notes_workspace_idx ON edge_notes(workspace_id);

ALTER TABLE edge_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_edge_notes" ON edge_notes;
CREATE POLICY "anon_select_edge_notes" ON edge_notes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_edge_notes" ON edge_notes;
CREATE POLICY "anon_insert_edge_notes" ON edge_notes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_edge_notes" ON edge_notes;
CREATE POLICY "anon_update_edge_notes" ON edge_notes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_edge_notes" ON edge_notes;
CREATE POLICY "anon_delete_edge_notes" ON edge_notes FOR DELETE TO anon, authenticated USING (true);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS workspaces_updated_at ON workspaces;
CREATE TRIGGER workspaces_updated_at BEFORE UPDATE ON workspaces FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS nodes_updated_at ON nodes;
CREATE TRIGGER nodes_updated_at BEFORE UPDATE ON nodes FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS edges_updated_at ON edges;
CREATE TRIGGER edges_updated_at BEFORE UPDATE ON edges FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS edge_notes_updated_at ON edge_notes;
CREATE TRIGGER edge_notes_updated_at BEFORE UPDATE ON edge_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
