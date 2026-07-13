"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { Calendar, CheckCircle2, ArrowRight, Loader2, ArrowRightLeft, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/utils/supabase/client"
import type { User } from "@supabase/supabase-js"
import type { Match } from "@/lib/types"

interface UpcomingSwap {
  id: string
  partner: string
  skill: string
  type: string
  created_at: string
}

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), [])
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [upcomingSwaps, setUpcomingSwaps] = useState<UpcomingSwap[]>([])
  const [stats, setStats] = useState({ totalSwaps: 0, taught: 0, learned: 0 })
  const [completedSwaps, setCompletedSwaps] = useState<Match[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }
      setUser(user)

      // Fetch upcoming (accepted) matches where user is the requester or provider
      const { data: asProvider } = await supabase
        .from('matches')
        .select(`
          *,
          swap_requests:request_id (
            description,
            offering:offering_skill_id (name),
            looking_for:looking_for_skill_id (name),
            requester:user_id (full_name, username)
          )
        `)
        .eq('provider_id', user.id)
        .eq('status', 'accepted')
        .limit(3)

      const { data: asRequester } = await supabase
        .from('matches')
        .select(`
          *,
          swap_requests:request_id (
            description,
            offering:offering_skill_id (name),
            looking_for:looking_for_skill_id (name)
          ),
          provider:provider_id (full_name, username)
        `)
        .in(
          'request_id',
          (await supabase
            .from('swap_requests')
            .select('id')
            .eq('user_id', user.id)).data?.map((r: { id: string }) => r.id) || []
        )
        .eq('status', 'accepted')
        .limit(3)

      // Fetch completed matches
      const { data: completed } = await supabase
        .from('matches')
        .select(`
          *,
          swap_requests:request_id (
            offering:offering_skill_id (name),
            looking_for:looking_for_skill_id (name)
          ),
          provider:provider_id (full_name, username)
        `)
        .in(
          'request_id',
          (await supabase
            .from('swap_requests')
            .select('id')
            .eq('user_id', user.id)).data?.map((r: { id: string }) => r.id) || []
        )
        .eq('status', 'completed')
        .limit(5)

      // My swap requests count
      const { count: myRequests } = await supabase
        .from('swap_requests')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      const { count: myTaught } = await supabase
        .from('matches')
        .select('*', { count: 'exact', head: true })
        .eq('provider_id', user.id)
        .eq('status', 'completed')

      const allUpcoming: UpcomingSwap[] = []
      const providerMatches = (asProvider || []) as unknown as Match[]
      const requesterMatches = (asRequester || []) as unknown as Match[]

      providerMatches.forEach((m) => {
        allUpcoming.push({
          id: m.id,
          partner: m.swap_requests?.requester?.full_name || m.swap_requests?.requester?.username || 'Anonymous',
          skill: m.swap_requests?.offering?.name || '—',
          type: 'Teaching',
          created_at: m.created_at || '',
        })
      })
      requesterMatches.forEach((m) => {
        allUpcoming.push({
          id: m.id,
          partner: m.provider?.full_name || m.provider?.username || 'Anonymous',
          skill: m.swap_requests?.looking_for?.name || '—',
          type: 'Learning',
          created_at: m.created_at || '',
        })
      })

      setUpcomingSwaps(allUpcoming.slice(0, 3))
      setCompletedSwaps((completed as unknown as Match[]) || [])
      setStats({
        totalSwaps: (myRequests || 0) + (myTaught || 0),
        taught: myTaught || 0,
        learned: myRequests || 0,
      })
      setLoading(false)
    }
    init()
  }, [supabase])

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
        <p className="text-zinc-400 text-lg">Please log in to view your dashboard.</p>
        <Link href="/login">
          <Button className="bg-gradient-brand border-none">Log In</Button>
        </Link>
      </div>
    )
  }

  const displayName = user.user_metadata?.full_name || user.user_metadata?.username || user.email?.split('@')[0]

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 container mx-auto">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-bold mb-2">Welcome back, {displayName}! 👋</h1>
          <p className="text-zinc-400">
            {upcomingSwaps.length > 0
              ? `You have ${upcomingSwaps.length} active swap${upcomingSwaps.length > 1 ? 's' : ''}.`
              : 'No active swaps yet. Create one to get started!'}
          </p>
        </div>
        <Link href="/swaps/create">
          <Button className="bg-gradient-brand border-none px-8 h-12 rounded-full font-bold">
            <Plus className="w-4 h-4 mr-2" /> Create New Swap
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Upcoming */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="glass border-white/10 rounded-[2rem] overflow-hidden">
            <CardHeader className="p-8 pb-0">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Calendar className="w-6 h-6 text-[var(--brand-teal)]" />
                Active Swaps
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-4">
              {upcomingSwaps.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-zinc-500 italic mb-4">No active swaps yet.</p>
                  <Link href="/discover">
                    <Button variant="outline" className="border-white/10 rounded-full">
                      Browse Skill Swaps
                    </Button>
                  </Link>
                </div>
              ) : (
                upcomingSwaps.map((swap) => (
                  <div
                    key={swap.id}
                    className="group flex flex-col md:flex-row items-start md:items-center justify-between p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all"
                  >
                    <div className="flex items-center gap-4 mb-4 md:mb-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--brand-purple)]/40 to-[var(--brand-teal)]/40 flex items-center justify-center text-white font-bold text-lg">
                        {swap.partner[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-white group-hover:text-[var(--brand-teal)] transition-colors">
                          {swap.partner}
                        </h4>
                        <p className="text-sm text-zinc-500">
                          {swap.type}{" "}
                          <span className="text-zinc-300 font-medium">{swap.skill}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="flex flex-col text-right">
                        <span className="text-xs text-zinc-500 flex items-center gap-1 justify-end">
                          <ArrowRightLeft className="w-3 h-3" /> Status
                        </span>
                        <span className="text-sm font-medium text-[var(--brand-teal)]">Accepted</span>
                      </div>
                      <Link href="/messages">
                        <Button variant="ghost" size="icon" className="rounded-full bg-white/5">
                          <ArrowRight className="w-5 h-5 text-zinc-400" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link href="/swaps" className="block">
              <div className="p-8 rounded-[2rem] bg-gradient-to-br from-[var(--brand-purple)]/20 to-transparent border border-white/10 hover:border-[var(--brand-purple)]/40 transition-colors cursor-pointer h-full">
                <h3 className="text-xl font-bold mb-2">My Offers</h3>
                <p className="text-zinc-400 text-sm mb-6">Manage the skills you are teaching.</p>
                <span className="text-[var(--brand-purple)] font-bold text-sm">View all offers →</span>
              </div>
            </Link>
            <Link href="/discover" className="block">
              <div className="p-8 rounded-[2rem] bg-gradient-to-br from-[var(--brand-teal)]/20 to-transparent border border-white/10 hover:border-[var(--brand-teal)]/40 transition-colors cursor-pointer h-full">
                <h3 className="text-xl font-bold mb-2">Discover Skills</h3>
                <p className="text-zinc-400 text-sm mb-6">Find skills you want to learn.</p>
                <span className="text-[var(--brand-teal)] font-bold text-sm">Browse community →</span>
              </div>
            </Link>
          </div>
        </div>

        {/* Right: Stats & History */}
        <div className="space-y-8">
          <Card className="glass border-white/10 rounded-[2rem]">
            <CardHeader className="p-8 pb-0">
              <CardTitle className="text-xl">Stats Overview</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Total Swaps</span>
                <span className="text-white font-bold">{stats.totalSwaps}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Skills Taught</span>
                <span className="text-white font-bold">{stats.taught}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Requests Made</span>
                <span className="text-white font-bold">{stats.learned}</span>
              </div>
              <div className="pt-4 border-t border-white/5">
                <p className="text-xs text-zinc-500 text-center uppercase tracking-widest font-bold">
                  Community Member
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass border-white/10 rounded-[2rem]">
            <CardHeader className="p-8 pb-0">
              <CardTitle className="text-xl">Completed Swaps</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-4">
              {completedSwaps.length === 0 ? (
                <p className="text-zinc-500 text-sm italic">No completed swaps yet.</p>
              ) : (
                completedSwaps.map((m) => (
                  <div key={m.id} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[var(--brand-teal)] flex-shrink-0" />
                    <span className="text-sm text-zinc-300">
                      Swapped {m.swap_requests?.offering?.name} with{" "}
                      {m.provider?.full_name || m.provider?.username || "someone"}
                    </span>
                  </div>
                ))
              )}
              <Link href="/swaps">
                <Button variant="ghost" className="w-full text-zinc-500 text-xs hover:text-white mt-2">
                  View All History
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
