"use client"

import { useEffect, useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, MapPin, ArrowRightLeft, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import type { SwapRequest } from "@/lib/types"

const categories = ["All", "Technology", "Arts", "Languages", "Sports", "Cooking", "Music", "Business"]

export default function DiscoverPage() {
  const [swaps, setSwaps] = useState<SwapRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [searchQuery, setSearchQuery] = useState("")
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    const fetchSwaps = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('swap_requests')
        .select(`
          *,
          profiles:user_id (username, full_name, avatar_url, location),
          offering:offering_skill_id (name, category),
          looking_for:looking_for_skill_id (name, category)
        `)
        .eq('status', 'open')

      if (error) {
        toast.error("Failed to load swaps")
      } else {
        setSwaps((data as unknown as SwapRequest[]) || [])
      }
      setLoading(false)
    }
    fetchSwaps()
  }, [supabase])

  const filteredSwaps = swaps.filter((swap) => {
    const matchesCategory = selectedCategory === "All" || 
                           swap.offering?.category === selectedCategory || 
                           swap.looking_for?.category === selectedCategory
    const matchesSearch = swap.offering?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         swap.looking_for?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         swap.description?.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const handleInterest = async (swapId: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error("Please login to express interest")
      return
    }

    const { error } = await supabase.from('matches').insert({
      request_id: swapId,
      provider_id: user.id,
      status: 'pending'
    })

    if (error) {
      toast.error("Could not send interest")
    } else {
      toast.success("Interest sent! The owner will be notified.")
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 container mx-auto">
      <div className="mb-12">
        <h1 className="text-4xl font-bold mb-4">Discover Skills</h1>
        <p className="text-zinc-400">Find the perfect match for your skill exchange.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6 mb-12">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <Input
            placeholder="Search skills..."
            className="pl-10 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-1 ring-[var(--brand-teal)]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              className={cn(
                "rounded-full px-6 whitespace-nowrap",
                selectedCategory === cat ? "bg-gradient-brand border-none" : "border-white/10"
              )}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--brand-teal)]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredSwaps.map((swap) => (
              <motion.div
                key={swap.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group glass p-6 rounded-[2rem] border-white/10 hover:border-white/20 transition-all duration-300 flex flex-col"
              >
                <div className="flex items-center gap-4 mb-6">
                  <Avatar className="w-12 h-12 border-2 border-[var(--brand-purple)]/30">
                    <AvatarImage src={swap.profiles?.avatar_url || undefined} />
                    <AvatarFallback>{swap.profiles?.username?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-bold text-white group-hover:text-[var(--brand-teal)] transition-colors">
                      {swap.profiles?.full_name || swap.profiles?.username || "Anonymous"}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {swap.profiles?.location || "Remote"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 rounded-2xl p-4 mb-6 border border-white/5">
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Teaching</span>
                      <span className="font-bold text-white">{swap.offering?.name}</span>
                    </div>
                    <ArrowRightLeft className="w-5 h-5 text-zinc-600" />
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Learning</span>
                      <span className="font-bold text-[var(--brand-teal)]">{swap.looking_for?.name}</span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-zinc-400 line-clamp-2 mb-6 flex-1">
                  {swap.description}
                </p>

                <Button 
                  onClick={() => handleInterest(swap.id)}
                  className="w-full bg-white/5 border border-white/10 hover:bg-gradient-brand hover:border-none group/btn rounded-xl py-6"
                >
                  Express Interest
                </Button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {!loading && filteredSwaps.length === 0 && (
        <div className="text-center py-20">
          <p className="text-zinc-500 text-lg italic">No swaps found.</p>
        </div>
      )}
    </div>
  )
}
