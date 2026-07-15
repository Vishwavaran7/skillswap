"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Sparkles, ArrowRightLeft, BookOpen, Loader2, Check, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import type { Skill } from "@/lib/types"

type RawSkill = Partial<Skill> & {
  label?: string
  title?: string
  skill_name?: string
}

type SkillDropdownProps = {
  value: string
  skills: Skill[]
  skillsByCategory: Record<string, Skill[]>
  open: boolean
  onChange: (id: string) => void
  setOpen: (value: boolean) => void
}

function SkillDropdown({
  value,
  skills,
  skillsByCategory,
  open,
  onChange,
  setOpen,
}: SkillDropdownProps) {
  const selected = skills.find((skill) => skill.id === value)

  return (
    <div className="relative" data-dropdown>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full h-12 rounded-xl bg-white/5 border border-white/10 px-4 flex items-center justify-between gap-3 text-left hover:bg-white/10 transition-colors"
      >
        <span className={`min-w-0 flex-1 truncate ${selected ? "text-white font-medium" : "text-zinc-500"}`}>
          {selected?.name?.trim() || (value ? "Selected skill" : "Choose a skill...")}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl bg-zinc-900 border border-white/10 shadow-2xl overflow-hidden">
          <div className="max-h-64 overflow-y-auto p-2 space-y-1">
            {Object.entries(skillsByCategory).map(([category, categorySkills]) => (
              <div key={category}>
                <div className="px-3 py-1.5 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  {category}
                </div>
                {categorySkills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      onChange(skill.id)
                      setOpen(false)
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-between gap-3 ${
                      value === skill.id
                        ? "bg-white/15 text-white font-semibold"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate">{skill.name}</span>
                    {value === skill.id && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[var(--brand-teal)]" />
                    )}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function CreateSwapPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [offeringSkillId, setOfferingSkillId] = useState("")
  const [lookingForSkillId, setLookingForSkillId] = useState("")
  const [description, setDescription] = useState("")

  const [offerOpen, setOfferOpen] = useState(false)
  const [learnOpen, setLearnOpen] = useState(false)

  useEffect(() => {
    const fetchSkills = async () => {
      const { data, error } = await supabase.from('skills').select('*').order('name')

      if (error) {
        toast.error("Failed to load skills")
        setLoading(false)
        return
      }

      // Normalize the skill payload so the UI always has a readable label.
      const normalizedSkills = ((data || []) as RawSkill[])
        .map((skill) => {
          if (!skill.id) return null

          const readableName =
            [skill.name, skill.label, skill.title, skill.skill_name]
              .find((value): value is string => typeof value === "string" && value.trim().length > 0)
              ?.trim() || "Unnamed skill"

          return {
            id: skill.id,
            name: readableName,
            category:
              typeof skill.category === "string" && skill.category.trim().length > 0
                ? skill.category.trim()
                : "Other",
            created_at: skill.created_at,
          } as Skill
        })
        .filter((skill): skill is Skill => Boolean(skill))

      setSkills(normalizedSkills)
      setLoading(false)
    }
    fetchSkills()
  }, [supabase])

  // Group skills by category
  const skillsByCategory = useMemo(() => {
    return skills.reduce((acc, skill) => {
      if (!acc[skill.category]) acc[skill.category] = []
      acc[skill.category].push(skill)
      return acc
    }, {} as Record<string, Skill[]>)
  }, [skills])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!offeringSkillId || !lookingForSkillId) {
      toast.error("Please select both skills")
      return
    }
    if (offeringSkillId === lookingForSkillId) {
      toast.error("Please select two different skills")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/swaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offeringSkillId, lookingForSkillId, description }),
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Failed to create swap request")
      } else {
        toast.success("Swap offer posted successfully! 🎉")
        router.push("/discover")
        router.refresh()
      }
    } catch {
      toast.error("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--brand-teal)]" />
      </div>
    )
  }

  return (
    <div
      className="min-h-screen pt-24 pb-20 px-4 container mx-auto flex items-center justify-center"
      onClick={(e) => {
        // Close dropdowns when clicking outside
        const target = e.target as HTMLElement
        if (!target.closest('[data-dropdown]')) {
          setOfferOpen(false)
          setLearnOpen(false)
        }
      }}
    >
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
              <div className="grid grid-cols-1 gap-6 relative md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end">
                {/* Offering */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[var(--brand-purple)] font-bold text-sm uppercase tracking-wider">
                    <Check className="w-4 h-4" />
                    What I can teach
                  </div>
                  <div className="space-y-2">
                    <Label>Select a Skill</Label>
                    <SkillDropdown
                      value={offeringSkillId}
                      skills={skills}
                      skillsByCategory={skillsByCategory}
                      onChange={setOfferingSkillId}
                      open={offerOpen}
                      setOpen={(v) => { setOfferOpen(v); if (v) setLearnOpen(false) }}
                    />
                  </div>
                </div>

                <div className="hidden md:flex h-12 items-center justify-center" aria-hidden="true">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 border border-white/10 shadow-lg">
                    <ArrowRightLeft className="w-4 h-4 text-zinc-400" />
                  </div>
                </div>

                {/* Looking For */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[var(--brand-teal)] font-bold text-sm uppercase tracking-wider">
                    <BookOpen className="w-4 h-4" />
                    What I want to learn
                  </div>
                  <div className="space-y-2">
                    <Label>Select a Skill</Label>
                    <SkillDropdown
                      value={lookingForSkillId}
                      skills={skills}
                      skillsByCategory={skillsByCategory}
                      onChange={setLookingForSkillId}
                      open={learnOpen}
                      setOpen={(v) => { setLearnOpen(v); if (v) setOfferOpen(false) }}
                    />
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
