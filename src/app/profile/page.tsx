"use client"

import { useEffect, useState, useMemo } from "react"
import { MapPin, Calendar, Star, Edit3, Plus, Sparkles, BookOpen, Loader2, Save, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import type { Profile, UserSkill, Review } from "@/lib/types"

export default function ProfilePage() {
  const supabase = useMemo(() => createClient(), [])
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [teachingSkills, setTeachingSkills] = useState<UserSkill[]>([])
  const [learningSkills, setLearningSkills] = useState<UserSkill[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [swapCount, setSwapCount] = useState(0)
  const [avgRating, setAvgRating] = useState<number | null>(null)

  // Edit form state
  const [editForm, setEditForm] = useState({ full_name: "", bio: "", location: "" })

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUser(user)

      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (profileData) {
        setProfile(profileData)
        setEditForm({
          full_name: profileData.full_name || "",
          bio: profileData.bio || "",
          location: profileData.location || "",
        })
      }

      // Fetch teaching skills
      const { data: teach } = await supabase
        .from('user_skills')
        .select('*, skill:skill_id (name, category)')
        .eq('user_id', user.id)
        .eq('type', 'teach')

      // Fetch learning skills
      const { data: learn } = await supabase
        .from('user_skills')
        .select('*, skill:skill_id (name, category)')
        .eq('user_id', user.id)
        .eq('type', 'learn')

      setTeachingSkills((teach as unknown as UserSkill[]) || [])
      setLearningSkills((learn as unknown as UserSkill[]) || [])

      // Fetch reviews
      const { data: reviewData } = await supabase
        .from('reviews')
        .select('*, reviewer:reviewer_id (full_name, username, avatar_url)')
        .eq('reviewee_id', user.id)
        .limit(10)

      const typedReviews = (reviewData as unknown as Review[]) || []
      setReviews(typedReviews)

      if (typedReviews.length > 0) {
        const avg = typedReviews.reduce((sum: number, r) => sum + r.rating, 0) / typedReviews.length
        setAvgRating(Math.round(avg * 10) / 10)
      }

      // Swap count
      const { count } = await supabase
        .from('swap_requests')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      setSwapCount(count || 0)
      setLoading(false)
    }
    init()
  }, [supabase])

  const handleSaveProfile = async () => {
    if (!user) return
    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: editForm.full_name,
        bio: editForm.bio,
        location: editForm.location,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)

    if (error) {
      toast.error("Failed to update profile")
    } else {
      setProfile((p) => p ? ({ ...p, ...editForm }) : null)
      toast.success("Profile updated!")
      setEditing(false)
    }
    setSaving(false)
  }

  const proficiencyLabel = (level: number) => {
    const labels: Record<number, string> = { 1: "Beginner", 2: "Elementary", 3: "Intermediate", 4: "Advanced", 5: "Expert" }
    return labels[level] || "Learner"
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--brand-teal)]" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <p className="text-zinc-400 text-lg">Please log in to view your profile.</p>
        <Link href="/login"><Button className="bg-gradient-brand border-none">Log In</Button></Link>
      </div>
    )
  }

  const displayName = profile?.full_name || profile?.username || user.email?.split('@')[0]
  const joinedDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently'

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 container mx-auto">
      {/* Profile Header */}
      <div className="relative mb-8">
        <div className="h-48 w-full rounded-[2.5rem] bg-gradient-to-r from-[var(--brand-purple)]/30 to-[var(--brand-teal)]/30 blur-sm absolute -z-10" />
        <div className="glass p-8 rounded-[2.5rem] border-white/10 flex flex-col md:flex-row items-center md:items-end gap-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 flex gap-2">
            {editing ? (
              <>
                <Button
                  variant="ghost" size="icon"
                  className="rounded-full bg-white/5 hover:bg-red-500/10"
                  onClick={() => setEditing(false)}
                >
                  <X className="w-5 h-5 text-zinc-400" />
                </Button>
                <Button
                  size="icon"
                  className="rounded-full bg-gradient-brand border-none"
                  onClick={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-5 h-5 text-white" />}
                </Button>
              </>
            ) : (
              <Button
                variant="ghost" size="icon"
                className="rounded-full bg-white/5 hover:bg-white/10"
                onClick={() => setEditing(true)}
              >
                <Edit3 className="w-5 h-5 text-zinc-400" />
              </Button>
            )}
          </div>

          <div className="relative">
            <Avatar className="w-32 h-32 md:w-40 md:h-40 border-4 border-[#09090b] shadow-2xl">
              <AvatarImage src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`} />
              <AvatarFallback>{displayName?.[0]?.toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <div className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[var(--brand-teal)] border-4 border-[#09090b] flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            </div>
          </div>

          <div className="flex-1 text-center md:text-left">
            {editing ? (
              <div className="space-y-3 max-w-md">
                <div>
                  <Label className="text-xs text-zinc-500 uppercase tracking-wider">Display Name</Label>
                  <Input
                    value={editForm.full_name}
                    onChange={(e) => setEditForm(f => ({ ...f, full_name: e.target.value }))}
                    className="bg-white/5 border-white/10 mt-1"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <Label className="text-xs text-zinc-500 uppercase tracking-wider">Bio</Label>
                  <Textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm(f => ({ ...f, bio: e.target.value }))}
                    className="bg-white/5 border-white/10 mt-1 min-h-[80px]"
                    placeholder="Tell the community about yourself..."
                  />
                </div>
                <div>
                  <Label className="text-xs text-zinc-500 uppercase tracking-wider">Location</Label>
                  <Input
                    value={editForm.location}
                    onChange={(e) => setEditForm(f => ({ ...f, location: e.target.value }))}
                    className="bg-white/5 border-white/10 mt-1"
                    placeholder="City, Country"
                  />
                </div>
              </div>
            ) : (
              <>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{displayName}</h1>
                <p className="text-zinc-400 mb-4 max-w-lg">
                  {profile?.bio || "No bio yet. Click the edit button to add one!"}
                </p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-zinc-500">
                  {profile?.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> {profile.location}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> Joined {joinedDate}
                  </span>
                  {avgRating && (
                    <span className="flex items-center gap-1 text-yellow-500">
                      <Star className="w-4 h-4 fill-current" /> {avgRating} ({reviews.length} reviews)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar */}
        <div className="space-y-8">
          <Card className="glass border-white/10 rounded-[2rem]">
            <CardContent className="p-6 grid grid-cols-2 gap-4">
              <div className="text-center p-4 rounded-2xl bg-white/5">
                <span className="block text-2xl font-bold text-white">{swapCount}</span>
                <span className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Swaps Made</span>
              </div>
              <div className="text-center p-4 rounded-2xl bg-white/5">
                <span className="block text-2xl font-bold text-white">{avgRating ?? '—'}</span>
                <span className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Avg Rating</span>
              </div>
            </CardContent>
          </Card>

          <Card className="glass border-white/10 rounded-[2rem]">
            <CardContent className="p-6">
              <h3 className="font-bold text-white mb-4">Achievements</h3>
              <div className="flex flex-wrap gap-2">
                {swapCount >= 5 && (
                  <Badge className="bg-blue-500/20 text-blue-400 border-none px-3 py-1">5+ Swaps</Badge>
                )}
                {swapCount >= 10 && (
                  <Badge className="bg-purple-500/20 text-purple-400 border-none px-3 py-1">10+ Swaps</Badge>
                )}
                {teachingSkills.length > 0 && (
                  <Badge className="bg-purple-500/20 text-purple-400 border-none px-3 py-1">Top Teacher</Badge>
                )}
                {reviews.length > 0 && (
                  <Badge className="bg-teal-500/20 text-teal-400 border-none px-3 py-1">Community Rated</Badge>
                )}
                {swapCount === 0 && teachingSkills.length === 0 && (
                  <p className="text-zinc-500 text-sm">Complete swaps to earn badges!</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="skills" className="w-full">
            <TabsList className="bg-white/5 p-1 rounded-2xl border border-white/10 mb-8 h-12">
              <TabsTrigger value="skills" className="rounded-xl flex-1 data-[state=active]:bg-white/10 data-[state=active]:text-white">
                Skills
              </TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-xl flex-1 data-[state=active]:bg-white/10 data-[state=active]:text-white">
                Reviews ({reviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="skills" className="space-y-8 outline-none">
              {/* Teaching */}
              <div className="glass p-8 rounded-[2.5rem] border-white/10">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[var(--brand-purple)]" />
                    Skills I Teach
                  </h3>
                  <Link href="/swaps/create">
                    <Button variant="outline" size="sm" className="rounded-full border-white/10 h-8">
                      <Plus className="w-4 h-4 mr-1" /> Add Offer
                    </Button>
                  </Link>
                </div>
                {teachingSkills.length === 0 ? (
                  <p className="text-zinc-500 italic text-sm">No teaching skills listed yet. Create a swap offer to add one!</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {teachingSkills.map((s) => (
                      <div key={s.id} className="bg-white/5 border border-white/5 p-4 rounded-2xl flex items-center justify-between">
                        <span className="font-medium text-white">{s.skill?.name}</span>
                        <Badge variant="secondary" className="bg-white/10 font-normal">
                          {proficiencyLabel(s.proficiency_level)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Learning */}
              <div className="glass p-8 rounded-[2.5rem] border-white/10">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[var(--brand-teal)]" />
                    Skills I Want to Learn
                  </h3>
                  <Link href="/discover">
                    <Button variant="outline" size="sm" className="rounded-full border-white/10 h-8">
                      <Plus className="w-4 h-4 mr-1" /> Discover
                    </Button>
                  </Link>
                </div>
                {learningSkills.length === 0 ? (
                  <p className="text-zinc-500 italic text-sm">No learning goals yet. Browse the discover page to find skills!</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {learningSkills.map((s) => (
                      <div key={s.id} className="bg-white/5 border border-white/5 p-4 rounded-2xl flex items-center justify-between">
                        <span className="font-medium text-white">{s.skill?.name}</span>
                        <Link href="/discover">
                          <Button size="sm" variant="ghost" className="text-[var(--brand-teal)] hover:bg-[var(--brand-teal)]/10 h-8">
                            Find Teacher
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="outline-none space-y-4">
              {reviews.length === 0 ? (
                <div className="glass p-12 rounded-[2rem] border-white/10 text-center">
                  <p className="text-zinc-500 italic">No reviews yet. Complete swaps to receive feedback from the community!</p>
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="glass p-6 rounded-2xl border-white/10">
                    <div className="flex items-center gap-4 mb-4">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={review.reviewer?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${review.reviewer?.username}`} />
                        <AvatarFallback>{review.reviewer?.full_name?.[0] || 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h4 className="font-bold text-white text-sm">
                          {review.reviewer?.full_name || review.reviewer?.username || 'Community Member'}
                        </h4>
                        <div className="flex text-yellow-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'opacity-30'}`} />
                          ))}
                        </div>
                      </div>
                      <span className="text-xs text-zinc-500">
                        {review.created_at ? new Date(review.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400">{review.comment || 'Great swap!'}</p>
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
