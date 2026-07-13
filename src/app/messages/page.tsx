"use client"

import { useEffect, useRef, useState, useMemo, useCallback } from "react"
import { Search, Send, MoreVertical, Loader2 } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import type { Message } from "@/lib/types"

interface Conversation {
  matchId: string
  partner?: {
    id: string
    full_name: string | null
    username: string
    avatar_url: string | null
  }
  skill?: string
  wantSkill?: string
  status: string
}

export default function MessagesPage() {
  const supabase = useMemo(() => createClient(), [])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedMatch, setSelectedMatch] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  const selectConversation = useCallback(async (convo: Conversation) => {
    setSelectedMatch(convo)
    setMessages([])

    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:sender_id (full_name, username, avatar_url)')
      .eq('match_id', convo.matchId)
      .order('created_at', { ascending: true })

    if (!error) setMessages((data as unknown as Message[]) || [])
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }, [supabase])

  const loadConversations = useCallback(async (userId: string) => {
    // Get all accepted matches involving the current user
    const mySwapIds = (await supabase
      .from('swap_requests')
      .select('id')
      .eq('user_id', userId)).data?.map((r: { id: string }) => r.id) || []

    const { data: asRequester } = await supabase
      .from('matches')
      .select(`
        id, status, created_at,
        provider:provider_id (id, full_name, username, avatar_url),
        swap_requests:request_id (
          offering:offering_skill_id (name),
          looking_for:looking_for_skill_id (name)
        )
      `)
      .in('request_id', mySwapIds.length ? mySwapIds : ['00000000-0000-0000-0000-000000000000'])
      .in('status', ['accepted', 'completed'])

    const { data: asProvider } = await supabase
      .from('matches')
      .select(`
        id, status, created_at,
        swap_requests:request_id (
          offering:offering_skill_id (name),
          looking_for:looking_for_skill_id (name),
          requester:user_id (id, full_name, username, avatar_url)
        )
      `)
      .eq('provider_id', userId)
      .in('status', ['accepted', 'completed'])

    const convos: Conversation[] = []

    interface RawRequesterMatch {
      id: string
      status: string
      provider: {
        id: string
        full_name: string | null
        username: string
        avatar_url: string | null
      }
      swap_requests?: {
        offering?: { name: string }
        looking_for?: { name: string }
      }
    }

    interface RawProviderMatch {
      id: string
      status: string
      swap_requests?: {
        offering?: { name: string }
        looking_for?: { name: string }
        requester: {
          id: string
          full_name: string | null
          username: string
          avatar_url: string | null
        }
      }
    }

    const reqMatches = (asRequester || []) as unknown as RawRequesterMatch[]
    const provMatches = (asProvider || []) as unknown as RawProviderMatch[]

    reqMatches.forEach((m) => {
      convos.push({
        matchId: m.id,
        partner: m.provider,
        skill: m.swap_requests?.offering?.name,
        wantSkill: m.swap_requests?.looking_for?.name,
        status: m.status,
      })
    })
    provMatches.forEach((m) => {
      convos.push({
        matchId: m.id,
        partner: m.swap_requests?.requester,
        skill: m.swap_requests?.looking_for?.name,
        wantSkill: m.swap_requests?.offering?.name,
        status: m.status,
      })
    })

    setConversations(convos)

    // Auto-select first conversation
    if (convos.length > 0 && !selectedMatch) {
      selectConversation(convos[0])
    }
  }, [supabase, selectedMatch, selectConversation])

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUser(user)

      await loadConversations(user.id)
      setLoading(false)
    }
    init()
  }, [supabase, loadConversations])

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedMatch || !user) return
    setSending(true)

    const { error } = await supabase.from('messages').insert({
      match_id: selectedMatch.matchId,
      sender_id: user.id,
      content: newMessage.trim(),
    })

    if (error) {
      toast.error("Failed to send message")
    } else {
      setNewMessage("")
      // Reload messages
      const { data } = await supabase
        .from('messages')
        .select('*, sender:sender_id (full_name, username, avatar_url)')
        .eq('match_id', selectedMatch.matchId)
        .order('created_at', { ascending: true })
      setMessages((data as unknown as Message[]) || [])
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
    setSending(false)
  }

  useEffect(() => {
    if (!selectedMatch) return
    const channel = supabase
      .channel(`match-${selectedMatch.matchId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${selectedMatch.matchId}`,
      }, async () => {
        const { data } = await supabase
          .from('messages')
          .select('*, sender:sender_id (full_name, username, avatar_url)')
          .eq('match_id', selectedMatch.matchId)
          .order('created_at', { ascending: true })
        setMessages((data as unknown as Message[]) || [])
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [selectedMatch, supabase])

  const filteredConversations = conversations.filter(c =>
    (c.partner?.full_name || c.partner?.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.skill || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--brand-teal)]" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="h-screen flex items-center justify-center flex-col gap-4">
        <p className="text-zinc-400 text-lg">Please log in to view messages.</p>
        <Link href="/login"><Button className="bg-gradient-brand border-none">Log In</Button></Link>
      </div>
    )
  }

  return (
    <div className="h-screen pt-16 flex overflow-hidden">
      {/* Sidebar */}
      <div className="w-full md:w-80 lg:w-96 border-r border-white/10 flex flex-col bg-zinc-950/50">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-bold mb-4">Messages</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <Input
              placeholder="Search chats..."
              className="pl-10 bg-white/5 border-white/10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-zinc-500 text-sm italic">
                {conversations.length === 0
                  ? "No conversations yet. Express interest in a swap to start chatting!"
                  : "No matching conversations."}
              </p>
              {conversations.length === 0 && (
                <Link href="/discover">
                  <Button variant="outline" className="border-white/10 rounded-full mt-4 text-xs">
                    Discover Swaps
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            filteredConversations.map((convo) => {
              const partnerName = convo.partner?.full_name || convo.partner?.username || 'Anonymous'
              const isSelected = selectedMatch?.matchId === convo.matchId
              return (
                <div
                  key={convo.matchId}
                  onClick={() => selectConversation(convo)}
                  className={`p-4 flex items-center gap-4 cursor-pointer transition-colors relative ${
                    isSelected ? 'bg-white/10' : 'hover:bg-white/5'
                  }`}
                >
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={convo.partner?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${partnerName}`} />
                    <AvatarFallback>{partnerName[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="font-bold text-white text-sm truncate">{partnerName}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                        convo.status === 'accepted'
                          ? 'bg-[var(--brand-teal)]/10 text-[var(--brand-teal)]'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}>
                        {convo.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 truncate">
                      {convo.skill} ⇄ {convo.wantSkill}
                    </p>
                  </div>
                </div>
              )
            })
          )}
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      {selectedMatch ? (
        <div className="hidden md:flex flex-1 flex-col relative">
          {/* Chat Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/20">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={
                  selectedMatch.partner?.avatar_url ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedMatch.partner?.username}`
                } />
                <AvatarFallback>
                  {(selectedMatch.partner?.full_name || selectedMatch.partner?.username || 'U')[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-bold text-white text-sm">
                  {selectedMatch.partner?.full_name || selectedMatch.partner?.username || 'Anonymous'}
                </h3>
                <p className="text-[10px] text-[var(--brand-teal)] font-medium">
                  Swapping: {selectedMatch.skill} ⇄ {selectedMatch.wantSkill}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="text-zinc-400">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-zinc-500 italic text-sm">No messages yet. Say hello! 👋</p>
                </div>
              )}
              {messages.map((msg) => {
                const isOwn = msg.sender_id === user.id
                return (
                  <div key={msg.id} className={`flex flex-col gap-1 ${isOwn ? 'items-end ml-auto' : 'items-start'} max-w-[80%]`}>
                    <div className={`p-4 rounded-2xl text-sm ${
                      isOwn
                        ? 'rounded-tr-none bg-[var(--brand-purple)] text-white font-medium'
                        : 'rounded-tl-none bg-white/5 border border-white/5 text-zinc-300'
                    }`}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-zinc-500 px-1">
                      {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-6 border-t border-white/10 bg-zinc-950/20">
            <div className="flex items-center gap-3">
              <Input
                placeholder="Type your message..."
                className="flex-1 bg-white/5 border-white/10 h-12 px-6 rounded-full focus:ring-1 ring-[var(--brand-teal)]"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
              />
              <Button
                onClick={sendMessage}
                disabled={sending || !newMessage.trim()}
                className="w-12 h-12 rounded-full bg-gradient-brand border-none p-0 flex items-center justify-center"
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 text-white" />}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center flex-col gap-4 text-center p-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center mb-2">
            <Send className="w-8 h-8 text-white opacity-60" />
          </div>
          <h2 className="text-xl font-bold text-white">Your Messages</h2>
          <p className="text-zinc-500 max-w-sm">
            {conversations.length === 0
              ? "Express interest in skill swaps on the Discover page to start conversations."
              : "Select a conversation from the list to start chatting."}
          </p>
          {conversations.length === 0 && (
            <Link href="/discover">
              <Button className="bg-gradient-brand border-none rounded-full mt-2">Browse Swaps</Button>
            </Link>
          )}
        </div>
      )}

      {/* Mobile empty state */}
      <div className="md:hidden flex-1 flex items-center justify-center p-6 text-center">
        <p className="text-zinc-500 italic">Select a contact to start chatting</p>
      </div>
    </div>
  )
}
