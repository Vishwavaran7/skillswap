"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { ArrowRightLeft, Plus, Loader2, Trash2, CheckCircle2, Clock, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import type { User } from "@supabase/supabase-js"

interface SwapWithMatches {
  id: string
  user_id: string
  offering_skill_id: string
  looking_for_skill_id: string
  description: string | null
  status: 'open' | 'matched' | 'completed' | 'cancelled'
  created_at: string
  offering?: {
    name: string
    category: string
  }
  looking_for?: {
    name: string
    category: string
  }
  matches?: {
    id: string
    status: string
    provider?: {
      id: string
      full_name: string | null
      username: string
      avatar_url: string | null
    }
  }[]
}

const statusConfig: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  open:      { label: "Open",      icon: Clock,         color: "text-[var(--brand-teal)]",    bg: "bg-[var(--brand-teal)]/10 border-[var(--brand-teal)]/20" },
  matched:   { label: "Matched",   icon: CheckCircle2,  color: "text-[var(--brand-purple)]",  bg: "bg-[var(--brand-purple)]/10 border-[var(--brand-purple)]/20" },
  completed: { label: "Completed", icon: CheckCircle2,  color: "text-green-400",              bg: "bg-green-400/10 border-green-400/20" },
  cancelled: { label: "Cancelled", icon: XCircle,       color: "text-zinc-500",               bg: "bg-zinc-800 border-zinc-700" },
}

export default function SwapsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [user, setUser] = useState<User | null>(null)
  const [swaps, setSwaps] = useState<SwapWithMatches[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>("all")

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUser(user)

      const { data, error } = await supabase
        .from('swap_requests')
        .select(`
          *,
          offering:offering_skill_id (name, category),
          looking_for:looking_for_skill_id (name, category),
          matches (id, status, provider:provider_id (full_name, username, avatar_url))
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        toast.error("Failed to load your swaps")
      } else {
        setSwaps((data as unknown as SwapWithMatches[]) || [])
      }
      setLoading(false)
    }
    init()
  }, [supabase])

  const cancelSwap = async (swapId: string) => {
    const { error } = await supabase
      .from('swap_requests')
      .update({ status: 'cancelled' })
      .eq('id', swapId)
      .eq('user_id', user?.id)

    if (error) {
      toast.error("Failed to cancel swap")
    } else {
      setSwaps(s => s.map(swap => swap.id === swapId ? { ...swap, status: 'cancelled' } : swap))
      toast.success("Swap cancelled")
    }
  }

  const deleteSwap = async (swapId: string) => {
    const { error } = await supabase
      .from('swap_requests')
      .delete()
      .eq('id', swapId)
      .eq('user_id', user?.id)

    if (error) {
      toast.error("Failed to delete swap")
    } else {
      setSwaps(s => s.filter(swap => swap.id !== swapId))
      toast.success("Swap deleted")
    }
  }

  const tabs = ["all", "open", "matched", "completed", "cancelled"]
  const filtered = filter === "all" ? swaps : swaps.filter(s => s.status === filter)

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
        <p className="text-zinc-400 text-lg">Please log in to view your swaps.</p>
        <Link href="/login"><Button className="bg-gradient-brand border-none">Log In</Button></Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 container mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-bold mb-2">My Swap Offers</h1>
          <p className="text-zinc-400">Manage all the skill swaps {"you've"} created.</p>
        </div>
        <Link href="/swaps/create">
          <Button className="bg-gradient-brand border-none px-8 h-12 rounded-full font-bold">
            <Plus className="w-4 h-4 mr-2" /> New Swap
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-8 scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all border ${
              filter === tab
                ? "bg-white/10 border-white/20 text-white"
                : "border-white/10 text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab !== "all" && (
              <span className="ml-2 text-xs opacity-60">
                ({swaps.filter(s => s.status === tab).length})
              </span>
            )}
            {tab === "all" && (
              <span className="ml-2 text-xs opacity-60">({swaps.length})</span>
            )}
          </button>
        ))}
      </div>

      {/* Swaps Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 glass rounded-[2rem] border-white/10">
          <p className="text-zinc-500 italic text-lg mb-4">
            {filter === "all" ? "You haven't created any swaps yet." : `No ${filter} swaps.`}
          </p>
          {filter === "all" && (
            <Link href="/swaps/create">
              <Button className="bg-gradient-brand border-none rounded-full">Create Your First Swap</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((swap) => {
            const cfg = statusConfig[swap.status] || statusConfig.open
            const StatusIcon = cfg.icon
            const acceptedMatch = swap.matches?.find((m) => m.status === 'accepted')
            const pendingCount = swap.matches?.filter((m) => m.status === 'pending').length || 0

            return (
              <div
                key={swap.id}
                className="glass rounded-[2rem] border-white/10 p-6 flex flex-col gap-4 hover:border-white/20 transition-all"
              >
                {/* Status Badge */}
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.color}`}>
                    <StatusIcon className="w-3 h-3" />
                    {cfg.label}
                  </span>
                  <span className="text-[10px] text-zinc-600 font-mono">
                    {new Date(swap.created_at).toLocaleDateString()}
                  </span>
                </div>

                {/* Skill Exchange */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">I Teach</span>
                      <span className="font-bold text-white text-sm">{swap.offering?.name || '—'}</span>
                      <span className="text-[10px] text-zinc-600">{swap.offering?.category}</span>
                    </div>
                    <ArrowRightLeft className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">I Learn</span>
                      <span className="font-bold text-[var(--brand-teal)] text-sm">{swap.looking_for?.name || '—'}</span>
                      <span className="text-[10px] text-zinc-600">{swap.looking_for?.category}</span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {swap.description && (
                  <p className="text-xs text-zinc-400 line-clamp-2">{swap.description}</p>
                )}

                {/* Match info */}
                {acceptedMatch ? (
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[var(--brand-teal)]" />
                    <span className="text-zinc-300">
                      Matched with{" "}
                      <span className="text-white font-medium">
                        {acceptedMatch.provider?.full_name || acceptedMatch.provider?.username || 'someone'}
                      </span>
                    </span>
                  </div>
                ) : pendingCount > 0 ? (
                  <div className="text-xs text-[var(--brand-purple)] font-medium">
                    {pendingCount} interested {pendingCount === 1 ? 'person' : 'people'} →{" "}
                    <Link href="/messages" className="underline underline-offset-2">View in Messages</Link>
                  </div>
                ) : null}

                {/* Actions */}
                <div className="flex gap-2 mt-auto pt-2 border-t border-white/5">
                  {swap.status === 'open' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl flex-1 text-xs"
                      onClick={() => cancelSwap(swap.id)}
                    >
                      Cancel
                    </Button>
                  )}
                  {swap.status === 'cancelled' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl flex-1 text-xs"
                      onClick={() => deleteSwap(swap.id)}
                    >
                      <Trash2 className="w-3 h-3 mr-1" /> Delete
                    </Button>
                  )}
                  <Link href="/messages" className="flex-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-white/10 hover:border-white/20 rounded-xl w-full text-xs"
                    >
                      Messages
                    </Button>
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
