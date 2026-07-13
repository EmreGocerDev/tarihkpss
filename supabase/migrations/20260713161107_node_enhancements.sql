/*
# Node enhancements: width/height, year columns, new node types

## Overview
Adds resizable node dimensions, year columns for timeline feature, and new node types.

## Changes
1. `nodes` — add `width integer DEFAULT 200`, `height integer DEFAULT 120`
2. `nodes` — add `year_start integer` (başlangıç yılı), `year_end integer` (bitiş yılı)
3. `nodes` — expand type CHECK constraint to include: 'event', 'battle', 'treaty', 'culture', 'religion'
4. Add indexes on year_start, year_end for timeline queries

## New Node Types
- `state` — Devlet / Beylik
- `person` — Kişi
- `note` — Not
- `source` — Ana Kaynak
- `event` — Olay
- `battle` — Savaş / Çatışma
- `treaty` — Antlaşma
- `culture` — Kültür / Sanat
- `religion` — Din / İnanç

## Notes
1. width/height allow users to resize nodes on the canvas
2. year_start/year_end enable the timeline slider feature — nodes within the selected year range appear bright, others are blurred
*/

-- Add width/height columns
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS width integer NOT NULL DEFAULT 200;
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS height integer NOT NULL DEFAULT 120;

-- Add year columns for timeline
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS year_start integer;
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS year_end integer;

-- Expand the type constraint to include new node types
ALTER TABLE nodes DROP CONSTRAINT IF EXISTS nodes_type_check;
ALTER TABLE nodes ADD CONSTRAINT nodes_type_check CHECK (
  type IN ('state', 'person', 'note', 'source', 'event', 'battle', 'treaty', 'culture', 'religion')
);

-- Indexes for timeline queries
CREATE INDEX IF NOT EXISTS nodes_year_start_idx ON nodes(year_start);
CREATE INDEX IF NOT EXISTS nodes_year_end_idx ON nodes(year_end);
