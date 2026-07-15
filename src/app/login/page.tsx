"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/utils/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Sparkles, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function AuthPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [username, setUsername] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (isSignUp) {
        if (!username) {
          toast.error("Please provide a nickname")
          setIsLoading(false)
          return
        }

        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username,
              full_name: username,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })
        if (error) throw error

        // If email confirmation is disabled, session is returned immediately
        if (signUpData.session && signUpData.user) {
          // Create profile row immediately (no email callback = no profile auto-creation)
          await supabase.from('profiles').upsert(
            {
              id: signUpData.user.id,
              username: username,
              full_name: username,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id', ignoreDuplicates: true }
          )
          toast.success("Account created! Welcome to SkillSwap. 🎉")
          router.push("/dashboard")
          router.refresh()
        } else {
          toast.success("Account created! Check your email to confirm.")
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        router.push("/dashboard")
        router.refresh()
      }
    } catch (error) {
      const err = error as Error
      toast.error(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#09090b]">
      <div className="absolute inset-0 bg-gradient-brand opacity-5 blur-[100px] pointer-events-none" />
      
      <Card className="glass w-full max-w-md border-white/10 rounded-[2.5rem] overflow-hidden">
        <CardHeader className="text-center p-8">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-brand flex items-center justify-center mb-6">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-3xl font-bold">
            {isSignUp ? "Join SkillSwap" : "Welcome Back"}
          </CardTitle>
          <CardDescription>
            {isSignUp 
              ? "Create an account to start trading skills." 
              : "Sign in to manage your swaps and messages."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8 pt-0">
          <form onSubmit={handleAuth} className="space-y-4">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="username">Nickname</Label>
                <Input 
                  id="username" 
                  placeholder="How should we call you?" 
                  className="bg-white/5 border-white/10 h-12 rounded-xl"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required 
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com" 
                className="bg-white/5 border-white/10 h-12 rounded-xl"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                className="bg-white/5 border-white/10 h-12 rounded-xl"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
            <Button 
              className="w-full h-12 bg-gradient-brand border-none rounded-xl font-bold text-lg" 
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isSignUp ? "Create Account" : "Sign In")}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="p-8 bg-white/5 border-t border-white/5 flex flex-col gap-4">
          <Button 
            variant="link" 
            className="text-zinc-400 hover:text-white"
            onClick={() => setIsSignUp(!isSignUp)}
          >
            {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
