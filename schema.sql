-- AIHub Supabase Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Research papers table
create table if not exists research_papers (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  slug text unique not null,
  category text not null check (category in (
    'machine-learning', 'robotics', 'humanoid-robots', 'ai-agents',
    'computer-vision', 'nlp-llms', 'ai-safety', 'autonomous-systems',
    'reinforcement-learning', 'neural-networks'
  )),
  authors jsonb not null default '[]',
  source text not null,
  published_date date not null,
  added_date timestamptz default now(),
  tags text[] default '{}',
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced', 'expert')),
  abstract text not null,
  simple_summary text not null,
  technical_summary text not null,
  external_url text,
  is_featured boolean default false,
  view_count integer default 0,
  read_time integer default 10,
  image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Newsletter subscriptions
create table if not exists newsletter_subscriptions (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  subscribed_at timestamptz default now(),
  is_active boolean default true
);

-- Contact messages
create table if not exists contact_messages (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz default now(),
  is_read boolean default false
);

-- Indexes
create index idx_papers_category on research_papers(category);
create index idx_papers_difficulty on research_papers(difficulty);
create index idx_papers_featured on research_papers(is_featured);
create index idx_papers_published_date on research_papers(published_date desc);
create index idx_papers_slug on research_papers(slug);

-- Full text search
create index idx_papers_fts on research_papers
  using gin(to_tsvector('english', title || ' ' || abstract || ' ' || simple_summary));

-- RLS (Row Level Security)
alter table research_papers enable row level security;
alter table newsletter_subscriptions enable row level security;
alter table contact_messages enable row level security;

-- Public read access for research papers
create policy "Anyone can read research papers"
  on research_papers for select
  using (true);

-- Only service role can insert/update/delete
create policy "Service role can manage papers"
  on research_papers for all
  using (auth.role() = 'service_role');

-- Newsletter: anyone can subscribe
create policy "Anyone can subscribe to newsletter"
  on newsletter_subscriptions for insert
  with check (true);

-- Contact: anyone can submit
create policy "Anyone can submit contact message"
  on contact_messages for insert
  with check (true);

-- Update trigger for updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_papers_updated_at
  before update on research_papers
  for each row execute function update_updated_at();

-- Increment view count function
create or replace function increment_view_count(paper_id uuid)
returns void as $$
begin
  update research_papers
  set view_count = view_count + 1
  where id = paper_id;
end;
$$ language plpgsql security definer;
