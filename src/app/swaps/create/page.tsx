"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Sparkles, ArrowRightLeft, BookOpen, Loader2, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import type { Skill } from "@/lib/types"

export default function CreateSwapPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [offeringSkillId, setOfferingSkillId] = useState("")
  const [lookingForSkillId, setLookingForSkillId] = useState("")
  const [description, setDescription] = useState("")

  useEffect(() => {
    const fetchSkills = async () => {
      const { data, error } = await supabase.from('skills').select('*').order('name')
      if (!error) setSkills(data || [])
      setLoading(false)
    }
    fetchSkills()
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!offeringSkillId || !lookingForSkillId) {
      toast.error("Please select both skills")
      return
    }

    setSubmitting(true)
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error("You must be logged in to create a swap")
      setSubmitting(false)
      return
    }

    const { error } = await supabase.from('swap_requests').insert({
      user_id: user.id,
      offering_skill_id: offeringSkillId,
      looking_for_skill_id: lookingForSkillId,
      description,
      status: 'open'
    })

    if (error) {
      toast.error("Failed to create swap request")
    } else {
      toast.success("Swap offer posted successfully!")
      router.push("/discover")
      router.refresh()
    }
    setSubmitting(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--brand-teal)]" />
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 container mx-auto flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl"
      >
        <Card className="glass border-white/10 rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-8 text-center bg-white/5 border-b border-white/5">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-brand flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold">Create a Swap Offer</CardTitle>
            <CardDescription>
              Share your expertise and find someone to teach you something new.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
                {/* Offering */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[var(--brand-purple)] font-bold text-sm uppercase tracking-wider">
                    <Check className="w-4 h-4" />
                    What I can teach
                  </div>
                  <div className="space-y-2">
                    <Label>Select a Skill</Label>
                    <Select onValueChange={(v) => setOfferingSkillId(v || "")} value={offeringSkillId}>
                      <SelectTrigger className="bg-white/5 border-white/10 h-12 rounded-xl">
                        <SelectValue placeholder="Choose a skill..." />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-white/10 text-white">
                        {skills.map((skill) => (
                          <SelectItem key={skill.id} value={skill.id}>
                            {skill.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="hidden md:flex absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-800 border border-white/10 items-center justify-center z-10">
                  <ArrowRightLeft className="w-4 h-4 text-zinc-500" />
                </div>

                {/* Looking For */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[var(--brand-teal)] font-bold text-sm uppercase tracking-wider">
                    <BookOpen className="w-4 h-4" />
                    What I want to learn
                  </div>
                  <div className="space-y-2">
                    <Label>Select a Skill</Label>
                    <Select onValueChange={(v) => setLookingForSkillId(v || "")} value={lookingForSkillId}>
                      <SelectTrigger className="bg-white/5 border-white/10 h-12 rounded-xl">
                        <SelectValue placeholder="Choose a skill..." />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-white/10 text-white">
                        {skills.map((skill) => (
                          <SelectItem key={skill.id} value={skill.id}>
                            {skill.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Tell us more (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="e.g. I have 5 years of experience in React. Looking for someone to practice French conversation with twice a week."
                  className="bg-white/5 border-white/10 min-h-[120px] rounded-2xl p-4"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="pt-4">
                <Button 
                  disabled={submitting}
                  type="submit"
                  className="w-full h-14 bg-gradient-brand border-none rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity"
                >
                  {submitting ? <Loader2 className="w-6 h-6 animate-spin" /> : "Post Swap Offer"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
