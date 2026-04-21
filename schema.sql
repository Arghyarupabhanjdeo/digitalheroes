-- ==========================================
-- DIGITAL HEROES - PERFECTED DATABASE SCHEMA
-- ==========================================
-- Purpose: Complete storage engine for subscription-driven golf impact platform.
-- Requirements: PRD Sections 10, 11, 12.
-- Location: Supabase SQL Editor

-- 0. CLEAN START (Optional - Uncomment to reset)
-- DROP TABLE IF EXISTS winnings;
-- DROP TABLE IF EXISTS scores;
-- DROP TABLE IF EXISTS draws;
-- DROP TABLE IF EXISTS profiles;
-- DROP TABLE IF EXISTS charities;
-- DROP FUNCTION IF EXISTS maintain_score_limit();

-- 1. CORE TABLES
-- ==========================================

-- 1.1 Charities: Global impact partners
CREATE TABLE IF NOT EXISTS charities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 1.2 Profiles: Extended user data (mapped to Auth)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  charity_id UUID REFERENCES charities(id) ON DELETE SET NULL,
  charity_percent INTEGER DEFAULT 10 CHECK (charity_percent >= 10 AND charity_percent <= 100),
  subscription_status TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('active', 'inactive', 'lapsed')),
  subscription_plan TEXT CHECK (subscription_plan IN ('monthly', 'yearly')),
  renewal_date TIMESTAMP WITH TIME ZONE,
  total_winnings NUMERIC DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 1.3 Scores: Restricted to last 5 Stableford entries
CREATE TABLE IF NOT EXISTS scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  score INTEGER CHECK (score >= 1 AND score <= 45) NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, date)
);

-- 1.4 Draws: System-wide draw registry
CREATE TABLE IF NOT EXISTS draws (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numbers INTEGER[] NOT NULL,
  prize_pool_total NUMERIC DEFAULT 0,
  logic_type TEXT DEFAULT 'random' CHECK (logic_type IN ('random', 'algorithmic')),
  status TEXT DEFAULT 'published' CHECK (status IN ('simulated', 'published')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 1.5 Winnings: Prize and match tracking
CREATE TABLE IF NOT EXISTS winnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  draw_id UUID REFERENCES draws(id) ON DELETE CASCADE NOT NULL,
  match_count INTEGER NOT NULL CHECK (match_count >= 3),
  amount NUMERIC NOT NULL,
  payout_status TEXT DEFAULT 'pending' CHECK (payout_status IN ('pending', 'paid', 'rejected')),
  proof_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. AUTOMATION & BUSINESS LOGIC
-- ==========================================

-- 2.1 Trigger: Automatically maintain exactly 5 latest scores
CREATE OR REPLACE FUNCTION maintain_score_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM scores WHERE user_id = NEW.user_id) > 5 THEN
    DELETE FROM scores
    WHERE id = (
      SELECT id FROM scores
      WHERE user_id = NEW.user_id
      ORDER BY date ASC, created_at ASC
      LIMIT 1
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS maintain_score_limit_trigger ON scores;
CREATE TRIGGER maintain_score_limit_trigger
AFTER INSERT ON scores
FOR EACH ROW EXECUTE FUNCTION maintain_score_limit();

-- 3. SECURITY & ACCESS CONTROL (RLS)
-- ==========================================

ALTER TABLE charities ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE winnings ENABLE ROW LEVEL SECURITY;

-- Help function for admin check
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- 3.1 Charities Policies
CREATE POLICY "Public Read" ON charities FOR SELECT USING (true);
CREATE POLICY "Admin CRUD" ON charities FOR ALL USING (is_admin());

-- 3.2 Profiles Policies
CREATE POLICY "Own Profile Access" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Own Profile Update" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admin Profiles Access" ON profiles FOR SELECT USING (is_admin());

-- 3.3 Scores Policies
CREATE POLICY "Own Scores Management" ON scores FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admin Scores View" ON scores FOR SELECT USING (is_admin());

-- 3.4 Draws Policies
CREATE POLICY "Public Draws Read" ON draws FOR SELECT USING (true);
CREATE POLICY "Admin Draws Management" ON draws FOR ALL USING (is_admin());

-- 3.5 Winnings Policies
CREATE POLICY "Own Winnings Read" ON winnings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admin Winnings Management" ON winnings FOR ALL USING (is_admin());


-- 4. INITIAL SEEDING
-- ==========================================

INSERT INTO charities (name, description) VALUES
('Global Green Initiative', 'Promoting sustainable practices and reforestation projects worldwide.'),
('Children''s Hope Fund', 'Providing education and healthcare to underprivileged children.'),
('Animal Rescue Alliance', 'Dedicated to rescuing and rehabilitating endangered animals.'),
('Clean Water Now', 'Bringing safe drinking water to remote communities.'),
('Cancer Research Foundation', 'Supporting cutting-edge research into cancer treatment.')
ON CONFLICT (name) DO NOTHING;


