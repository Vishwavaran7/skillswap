"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Sparkles, Code, Music, Camera } from "lucide-react"

export function Hero() {
  return (
    <section className="relative pt-32 pb-20 overflow-hidden">
      {/* Background Blobs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full -z-10 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[var(--brand-purple)]/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[var(--brand-teal)]/20 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-zinc-400 mb-6">
            <span className="flex h-2 w-2 rounded-full bg-[var(--brand-teal)] animate-ping" />
            Join 2,000+ members trading skills daily
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/50">
            Trade Skills, <br className="hidden md:block" />
            <span className="text-gradient">Not Money</span>
          </h1>
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Learn from real people. Teach what you love. Join the {"world's"} most
            vibrant community of creators, builders, and learners.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/swaps/create">
              <Button size="lg" className="h-12 px-8 text-base bg-gradient-brand border-none hover:opacity-90 transition-opacity">
                Create a Swap
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/discover">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base border-white/10 hover:bg-white/5">
                Browse Skills
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Floating Skill Cards Preview */}
        <div className="mt-20 relative max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[
              { label: "Coding", icon: Code, color: "bg-blue-500", delay: 0.1 },
              { label: "Music", icon: Music, color: "bg-purple-500", delay: 0.2 },
              { label: "Design", icon: Sparkles, color: "bg-pink-500", delay: 0.3 },
              { label: "Photo", icon: Camera, color: "bg-teal-500", delay: 0.4 },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: item.delay, duration: 0.5 }}
                className="group relative"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="glass p-6 rounded-2xl border border-white/10 flex flex-col items-center gap-4 hover:-translate-y-2 transition-transform duration-300">
                  <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center text-white shadow-lg`}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <span className="font-semibold text-zinc-200">{item.label}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
