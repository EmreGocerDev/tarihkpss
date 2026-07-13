/*
# Multi-user auth: user_id columns + RLS policies

## Overview
Adds user_id to workspaces, nodes, edges, and edge_notes so each user only sees their own data.
Replaces the previous anon-accessible policies with authenticated-only, owner-scoped policies.

## Changes
1. `workspaces` — add `user_id uuid NOT NULL DEFAULT auth.uid()`
2. `nodes` — add `user_id uuid NOT NULL DEFAULT auth.uid()`
3. `edges` — add `user_id uuid NOT NULL DEFAULT auth.uid()`
4. `edge_notes` — add `user_id uuid NOT NULL DEFAULT auth.uid()`
5. Drop all old anon policies on all 4 tables
6. Create new owner-scoped CRUD policies (TO authenticated, auth.uid() = user_id)
7. Add indexes on user_id for all tables

## Security
- RLS stays enabled on all tables
- All policies scope to authenticated users only
- Owner check via auth.uid() = user_id

## Notes
1. user_id defaults to auth.uid() so inserts from authenticated clients work without explicitly passing user_id
2. Existing data was cleared before migration since it had no user_id
*/

-- Add user_id to workspaces
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS workspaces_user_idx ON workspaces(user_id);

-- Drop old policies on workspaces
DROP POLICY IF EXISTS "anon_select_workspaces" ON workspaces;
DROP POLICY IF EXISTS "anon_insert_workspaces" ON workspaces;
DROP POLICY IF EXISTS "anon_update_workspaces" ON workspaces;
DROP POLICY IF EXISTS "anon_delete_workspaces" ON workspaces;

CREATE POLICY "select_own_workspaces" ON workspaces FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_workspaces" ON workspaces FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_workspaces" ON workspaces FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_workspaces" ON workspaces FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Add user_id to nodes
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS nodes_user_idx ON nodes(user_id);

-- Drop old policies on nodes
DROP POLICY IF EXISTS "anon_select_nodes" ON nodes;
DROP POLICY IF EXISTS "anon_insert_nodes" ON nodes;
DROP POLICY IF EXISTS "anon_update_nodes" ON nodes;
DROP POLICY IF EXISTS "anon_delete_nodes" ON nodes;

CREATE POLICY "select_own_nodes" ON nodes FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_nodes" ON nodes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_nodes" ON nodes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_nodes" ON nodes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Add user_id to edges
ALTER TABLE edges ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS edges_user_idx ON edges(user_id);

-- Drop old policies on edges
DROP POLICY IF EXISTS "anon_select_edges" ON edges;
DROP POLICY IF EXISTS "anon_insert_edges" ON edges;
DROP POLICY IF EXISTS "anon_update_edges" ON edges;
DROP POLICY IF EXISTS "anon_delete_edges" ON edges;

CREATE POLICY "select_own_edges" ON edges FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_edges" ON edges FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_edges" ON edges FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_edges" ON edges FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Add user_id to edge_notes
ALTER TABLE edge_notes ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS edge_notes_user_idx ON edge_notes(user_id);

-- Drop old policies on edge_notes
DROP POLICY IF EXISTS "anon_select_edge_notes" ON edge_notes;
DROP POLICY IF EXISTS "anon_insert_edge_notes" ON edge_notes;
DROP POLICY IF EXISTS "anon_update_edge_notes" ON edge_notes;
DROP POLICY IF EXISTS "anon_delete_edge_notes" ON edge_notes;

CREATE POLICY "select_own_edge_notes" ON edge_notes FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_edge_notes" ON edge_notes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_edge_notes" ON edge_notes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_edge_notes" ON edge_notes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
