-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  location TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create skills table
CREATE TABLE skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_skills table
CREATE TABLE user_skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('teach', 'learn')),
  proficiency_level INTEGER CHECK (proficiency_level BETWEEN 1 AND 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create swap_requests table
CREATE TABLE swap_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  offering_skill_id UUID REFERENCES skills(id),
  looking_for_skill_id UUID REFERENCES skills(id),
  description TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'matched', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create matches table
CREATE TABLE matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID REFERENCES swap_requests(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create messages table
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reviews table
CREATE TABLE reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reviewer_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  reviewee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE swap_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Profiles: Anyone can read, only owner can update
CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON profiles FOR UPDATE USING (auth.uid() = id);

-- Skills: Anyone can read
CREATE POLICY "Skills are viewable by everyone." ON skills FOR SELECT USING (true);

-- User Skills: Anyone can read, only owner can manage
CREATE POLICY "User skills are viewable by everyone." ON user_skills FOR SELECT USING (true);
CREATE POLICY "Users can manage their own skills." ON user_skills FOR ALL USING (auth.uid() = user_id);

-- Swap Requests: Anyone can read, only owner can manage
CREATE POLICY "Swap requests are viewable by everyone." ON swap_requests FOR SELECT USING (true);
CREATE POLICY "Users can manage their own swap requests." ON swap_requests FOR ALL USING (auth.uid() = user_id);

-- Matches: Only participants can see/manage
CREATE POLICY "Participants can view matches." ON matches FOR SELECT USING (
  auth.uid() = provider_id OR 
  auth.uid() IN (SELECT user_id FROM swap_requests WHERE id = request_id)
);

-- Messages: Only participants can see/send
CREATE POLICY "Participants can view messages." ON messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM matches 
    WHERE id = match_id AND (
      provider_id = auth.uid() OR 
      EXISTS (SELECT 1 FROM swap_requests WHERE id = request_id AND user_id = auth.uid())
    )
  )
);

-- Reviews: Anyone can read, only participant can insert
CREATE POLICY "Reviews are viewable by everyone." ON reviews FOR SELECT USING (true);

-- Insert some default skills
INSERT INTO skills (name, category) VALUES
('Web Development', 'Technology'),
('Data Science', 'Technology'),
('Graphic Design', 'Arts'),
('Photography', 'Arts'),
('Spanish', 'Languages'),
('French', 'Languages'),
('Yoga', 'Sports'),
('Football', 'Sports'),
('Cooking (Italian)', 'Cooking'),
('Baking', 'Cooking'),
('Guitar', 'Music'),
('Piano', 'Music'),
('Public Speaking', 'Business'),
('Digital Marketing', 'Business');
