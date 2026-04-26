-- Extend activity_type enum
ALTER TYPE public.activity_type ADD VALUE IF NOT EXISTS 'cover_letter_generated';
ALTER TYPE public.activity_type ADD VALUE IF NOT EXISTS 'job_saved';
ALTER TYPE public.activity_type ADD VALUE IF NOT EXISTS 'skill_gap_analyzed';
ALTER TYPE public.activity_type ADD VALUE IF NOT EXISTS 'roadmap_generated';
ALTER TYPE public.activity_type ADD VALUE IF NOT EXISTS 'portfolio_generated';

-- ============ cover_letters ============
CREATE TABLE public.cover_letters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  job_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  job_description TEXT,
  body TEXT NOT NULL,
  tone TEXT NOT NULL DEFAULT 'professional',
  resume_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.cover_letters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own cover letters" ON public.cover_letters FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own cover letters" ON public.cover_letters FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own cover letters" ON public.cover_letters FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own cover letters" ON public.cover_letters FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER update_cover_letters_updated_at BEFORE UPDATE ON public.cover_letters FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ job_listings (public seed catalog) ============
CREATE TABLE public.job_listings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT NOT NULL,
  remote BOOLEAN NOT NULL DEFAULT false,
  experience_level TEXT NOT NULL DEFAULT 'mid',
  salary_min INTEGER,
  salary_max INTEGER,
  description TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  nice_to_have TEXT[] NOT NULL DEFAULT '{}',
  apply_url TEXT,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.job_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view job listings" ON public.job_listings FOR SELECT USING (true);

-- ============ saved_jobs ============
CREATE TABLE public.saved_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  job_listing_id UUID NOT NULL REFERENCES public.job_listings(id) ON DELETE CASCADE,
  match_score INTEGER,
  match_reasons TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, job_listing_id)
);
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own saved jobs" ON public.saved_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own saved jobs" ON public.saved_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own saved jobs" ON public.saved_jobs FOR DELETE USING (auth.uid() = user_id);

-- ============ skill_gaps ============
CREATE TABLE public.skill_gaps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  target_role TEXT NOT NULL,
  current_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  strengths TEXT[] NOT NULL DEFAULT '{}',
  learning_suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  readiness_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.skill_gaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own skill gaps" ON public.skill_gaps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own skill gaps" ON public.skill_gaps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own skill gaps" ON public.skill_gaps FOR DELETE USING (auth.uid() = user_id);

-- ============ career_roadmaps ============
CREATE TABLE public.career_roadmaps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  goal TEXT NOT NULL,
  horizon_months INTEGER NOT NULL DEFAULT 12,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.career_roadmaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own roadmaps" ON public.career_roadmaps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own roadmaps" ON public.career_roadmaps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own roadmaps" ON public.career_roadmaps FOR DELETE USING (auth.uid() = user_id);

-- ============ portfolios ============
CREATE TABLE public.portfolios (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  headline TEXT,
  about TEXT,
  email TEXT,
  location TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  socials JSONB NOT NULL DEFAULT '{}'::jsonb,
  theme TEXT NOT NULL DEFAULT 'midnight',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view portfolios" ON public.portfolios FOR SELECT USING (true);
CREATE POLICY "Users create own portfolio" ON public.portfolios FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own portfolio" ON public.portfolios FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own portfolio" ON public.portfolios FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER update_portfolios_updated_at BEFORE UPDATE ON public.portfolios FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ Indexes ============
CREATE INDEX idx_cover_letters_user ON public.cover_letters(user_id, created_at DESC);
CREATE INDEX idx_saved_jobs_user ON public.saved_jobs(user_id, created_at DESC);
CREATE INDEX idx_skill_gaps_user ON public.skill_gaps(user_id, created_at DESC);
CREATE INDEX idx_roadmaps_user ON public.career_roadmaps(user_id, created_at DESC);
CREATE INDEX idx_job_listings_role ON public.job_listings(role);
CREATE INDEX idx_portfolios_slug ON public.portfolios(slug);

-- ============ Seed job listings ============
INSERT INTO public.job_listings (company_name, role, location, remote, experience_level, salary_min, salary_max, description, required_skills, nice_to_have, apply_url) VALUES
('Linear', 'Senior Frontend Engineer', 'San Francisco, CA', true, 'senior', 160000, 220000, 'Build the next-gen issue tracker used by top product teams. Own design system primitives and shipping speed.', ARRAY['React','TypeScript','GraphQL','CSS','Performance'], ARRAY['Rust','WASM'], 'https://linear.app/careers'),
('Stripe', 'Full Stack Engineer, Payments', 'Remote (US)', true, 'mid', 150000, 200000, 'Ship payment infrastructure used by millions. Strong API design and reliability mindset required.', ARRAY['TypeScript','Node.js','PostgreSQL','REST APIs'], ARRAY['Ruby','Go'], 'https://stripe.com/jobs'),
('Vercel', 'Developer Experience Engineer', 'Remote', true, 'mid', 140000, 190000, 'Build delightful tooling for the Next.js community. Dev tools, docs, and demos.', ARRAY['Next.js','React','TypeScript','Documentation'], ARRAY['Edge Functions','OpenTelemetry'], 'https://vercel.com/careers'),
('Notion', 'Product Engineer', 'New York, NY', false, 'senior', 170000, 230000, 'Design and ship features for collaborative workspaces. End-to-end ownership.', ARRAY['React','TypeScript','Realtime','UX'], ARRAY['CRDTs','WebSockets'], 'https://notion.so/careers'),
('Figma', 'Frontend Engineer, Design Systems', 'Remote', true, 'mid', 145000, 195000, 'Maintain the Figma design system and component library used across products.', ARRAY['React','TypeScript','Storybook','Accessibility'], ARRAY['Design tokens'], 'https://figma.com/careers'),
('Anthropic', 'AI Product Engineer', 'San Francisco, CA', true, 'senior', 180000, 260000, 'Ship Claude-powered product features. Strong frontend + LLM integration experience.', ARRAY['React','TypeScript','LLM APIs','Streaming'], ARRAY['Python','Evals'], 'https://anthropic.com/careers'),
('OpenAI', 'Software Engineer, Applied', 'San Francisco, CA', false, 'senior', 200000, 300000, 'Work on ChatGPT product surfaces. High-impact frontend and backend work.', ARRAY['TypeScript','React','Node.js','LLMs'], ARRAY['Python','Distributed systems'], 'https://openai.com/careers'),
('Perplexity', 'Frontend Engineer', 'Remote', true, 'mid', 140000, 190000, 'Build the future of answer engines. Performance-obsessed UI work.', ARRAY['React','Next.js','TypeScript','Tailwind'], ARRAY['Streaming UI'], 'https://perplexity.ai/careers'),
('Supabase', 'Developer Advocate Engineer', 'Remote', true, 'mid', 130000, 180000, 'Ship demos, write tutorials, and grow the open source community.', ARRAY['TypeScript','PostgreSQL','React','Writing'], ARRAY['Edge Functions','RLS'], 'https://supabase.com/careers'),
('Lovable', 'Product Engineer', 'Stockholm, Sweden', true, 'mid', 110000, 160000, 'Build the AI app builder loved by founders worldwide.', ARRAY['React','TypeScript','LLMs','Product sense'], ARRAY['Vite','Edge Functions'], 'https://lovable.dev/careers'),
('Cloudflare', 'Backend Engineer', 'Remote', true, 'mid', 140000, 185000, 'Ship edge infrastructure used by millions of websites.', ARRAY['TypeScript','Workers','Distributed systems'], ARRAY['Rust'], 'https://cloudflare.com/careers'),
('Airbnb', 'Senior Software Engineer', 'San Francisco, CA', false, 'senior', 175000, 240000, 'Improve guest and host experiences across web and mobile.', ARRAY['React','TypeScript','Node.js','GraphQL'], ARRAY['React Native'], 'https://airbnb.com/careers'),
('Discord', 'Frontend Engineer', 'San Francisco, CA', true, 'mid', 150000, 200000, 'Build real-time chat experiences used by hundreds of millions.', ARRAY['React','TypeScript','WebSockets'], ARRAY['Electron'], 'https://discord.com/careers'),
('Replit', 'Full Stack Engineer', 'Remote', true, 'mid', 140000, 190000, 'Build the collaborative coding environment used by 20M+ developers.', ARRAY['TypeScript','React','Node.js','Postgres'], ARRAY['Containers','Bun'], 'https://replit.com/careers'),
('Datadog', 'Software Engineer, Observability', 'New York, NY', false, 'mid', 145000, 195000, 'Ship observability dashboards used by Fortune 500 teams.', ARRAY['React','TypeScript','D3','Performance'], ARRAY['Go','Time series'], 'https://datadoghq.com/careers'),
('Hex', 'Product Engineer', 'Remote', true, 'mid', 140000, 190000, 'Build collaborative data notebooks for analysts and data teams.', ARRAY['React','TypeScript','Python','SQL'], ARRAY['Data viz'], 'https://hex.tech/careers'),
('Retool', 'Frontend Platform Engineer', 'San Francisco, CA', true, 'senior', 170000, 230000, 'Architect the editor experience for the leading internal tools platform.', ARRAY['React','TypeScript','State management','Performance'], ARRAY['Drag & drop','Canvas'], 'https://retool.com/careers'),
('GitHub', 'Software Engineer, Copilot', 'Remote', true, 'senior', 175000, 235000, 'Improve Copilot suggestions and developer flow inside GitHub.', ARRAY['TypeScript','LLMs','React','VS Code APIs'], ARRAY['Ruby on Rails'], 'https://github.com/careers'),
('Shopify', 'Senior Frontend Developer', 'Remote', true, 'senior', 160000, 220000, 'Build merchant-facing dashboards used by millions of stores.', ARRAY['React','TypeScript','GraphQL','Polaris'], ARRAY['Ruby','Rails'], 'https://shopify.com/careers'),
('Asana', 'Software Engineer', 'San Francisco, CA', false, 'mid', 150000, 200000, 'Ship work management features used across enterprise teams.', ARRAY['React','TypeScript','Node.js'], ARRAY['Realtime collaboration'], 'https://asana.com/jobs');