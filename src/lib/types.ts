export interface Profile {
  id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  location: string | null
  updated_at?: string
  created_at?: string
}

export interface Skill {
  id: string
  name: string
  category: string
  created_at?: string
}

export interface UserSkill {
  id: string
  user_id: string
  skill_id: string
  type: 'teach' | 'learn'
  proficiency_level: number
  created_at?: string
  skill?: {
    name: string
    category: string
  }
}

export interface SwapRequest {
  id: string
  user_id: string
  offering_skill_id: string
  looking_for_skill_id: string
  description: string | null
  status: 'open' | 'matched' | 'completed' | 'cancelled'
  created_at?: string
  profiles?: Profile
  offering?: {
    name: string
    category: string
  }
  looking_for?: {
    name: string
    category: string
  }
}

export interface Match {
  id: string
  request_id: string
  provider_id: string
  status: 'pending' | 'accepted' | 'rejected' | 'completed'
  created_at?: string
  swap_requests?: {
    description?: string | null
    offering?: {
      name: string
    }
    looking_for?: {
      name: string
    }
    requester?: {
      full_name: string | null
      username: string
    }
  }
  provider?: Profile
}

export interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  created_at?: string
  sender?: {
    full_name: string | null
    username: string
    avatar_url: string | null
  }
}

export interface Review {
  id: string
  reviewer_id: string
  reviewee_id: string
  match_id: string
  rating: number
  comment: string | null
  created_at?: string
  reviewer?: Profile
}
