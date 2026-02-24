-- Revision Tracker tables

-- One row per revision pass (e.g. "Draft 2", "Post-Beta Pass")
create table if not exists revision_rounds (
  id          uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null,
  label       text not null,
  round_number int not null default 1,
  created_at  timestamptz not null default now()
);

-- One row per chapter per round
create table if not exists revision_entries (
  id               uuid primary key default gen_random_uuid(),
  round_id         uuid not null references revision_rounds(id) on delete cascade,
  manuscript_id    uuid not null,
  chapter_id       uuid not null,
  status           text not null default 'pending' check (status in ('pending','in_progress','revised')),
  notes            text,
  content_snapshot text,
  revised_at       timestamptz,
  created_at       timestamptz not null default now()
);

-- Indexes
create index if not exists idx_revision_rounds_manuscript on revision_rounds(manuscript_id);
create index if not exists idx_revision_entries_round on revision_entries(round_id);
create index if not exists idx_revision_entries_chapter on revision_entries(chapter_id);

-- RLS: authors can only access their own manuscript data
alter table revision_rounds enable row level security;
alter table revision_entries enable row level security;

create policy "Authors manage own revision rounds"
  on revision_rounds for all
  using (
    manuscript_id in (
      select id from manuscripts where user_id = auth.uid()
    )
  )
  with check (
    manuscript_id in (
      select id from manuscripts where user_id = auth.uid()
    )
  );

create policy "Authors manage own revision entries"
  on revision_entries for all
  using (
    manuscript_id in (
      select id from manuscripts where user_id = auth.uid()
    )
  )
  with check (
    manuscript_id in (
      select id from manuscripts where user_id = auth.uid()
    )
  );
