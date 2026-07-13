import { Hero } from "@/components/hero";
import { Zap, Users, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Real Human Connections",
    description: "Forget generic tutorials. Learn directly from experts in a one-on-one session.",
    icon: Users,
  },
  {
    title: "Zero Cost Exchange",
    description: "Our platform runs on bartering. Teach a skill, learn a skill. No money involved.",
    icon: Zap,
  },
  {
    title: "Verified Community",
    description: "Every member is reviewed by the community to ensure high-quality exchanges.",
    icon: Shield,
  },
];

export default function Home() {
  return (
    <div className="flex flex-col">
      <Hero />

      {/* Features Section */}
      <section className="py-20 bg-zinc-950/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why SkillSwap?</h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              We believe knowledge should be shared, not sold. Our platform
              makes it easy to find mentors and students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <div
                key={i}
                className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/[0.07] transition-colors"
              >
                <div className="w-12 h-12 rounded-2xl bg-[var(--brand-purple)]/20 flex items-center justify-center text-[var(--brand-purple)] mb-6">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-white">
                  {feature.title}
                </h3>
                <p className="text-zinc-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-brand opacity-10 blur-[100px]" />
        <div className="container mx-auto px-4">
          <div className="glass p-12 md:p-20 rounded-[3rem] border-white/10 text-center relative">
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              Ready to teach <br className="hidden md:block" />
              what you love?
            </h2>
            <p className="text-lg text-zinc-400 mb-10 max-w-xl mx-auto">
              Join thousands of makers and creators who are already swapping skills.
              Your first match is just a few clicks away.
            </p>
            <Button size="lg" className="bg-white text-black hover:bg-zinc-200 h-14 px-10 text-lg font-bold rounded-full border-none">
              Join the Movement
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-white/10 text-center text-zinc-500 text-sm">
        <div className="container mx-auto px-4">
          <p>© 2026 SkillSwap. All rights reserved. Built with ❤️ for the community.</p>
        </div>
      </footer>
    </div>
  );
}
