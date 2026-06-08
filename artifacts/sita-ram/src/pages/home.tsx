import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { motion, type Variants } from "framer-motion";
import { LogOut, Plus, Settings, Shield, Swords, Trophy, Users } from "lucide-react";
import { Link } from "wouter";

const BG = "https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=1920&q=80";

// const container = {
//   hidden: { opacity: 0 },
//   show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
// };
// const item = {
//   hidden: { opacity: 0, y: 24 },
//   show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
// };
const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.2,
    },
  },
};

const item: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
  },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};
export default function Home() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col items-center">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${BG})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050810]/85 via-[#050810]/75 to-[#050810]/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center_top,rgba(251,191,36,0.07)_0%,transparent_60%)]" />

      <div className="particles-bg pointer-events-none">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${(i * 8.33) % 100}%`,
            animationDelay: `${(i * 0.7) % 5}s`,
            animationDuration: `${7 + (i % 4)}s`,
            width: `${(i % 3) + 1}px`, height: `${(i % 3) + 1}px`,
            opacity: 0.4 + (i % 3) * 0.1,
          }} />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-lg mx-auto px-5 py-8 flex flex-col min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex justify-between items-center mb-12"
        >
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 border-2 border-gold/40 shadow-[0_0_20px_rgba(251,191,36,0.2)] ring-2 ring-gold/10">
              <AvatarImage src={user?.avatar || undefined} />
              <AvatarFallback className="bg-primary/20 text-base font-heading text-primary-foreground">
                {user?.username?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-heading font-bold text-white text-sm">{user?.username}</p>
              <p className="text-gold/70 text-xs uppercase tracking-widest">Mortal Warrior</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={logout}
            className="text-white/30 hover:text-white hover:bg-white/5 rounded-xl border border-white/5">
            <LogOut className="h-4 w-4" />
          </Button>
        </motion.div>

        <div className="flex-1 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-center mb-10"
          >
            <h1 className="text-6xl md:text-7xl font-black font-heading leading-none mb-3"
              style={{
                background: "linear-gradient(135deg, #FBBF24 0%, #FDE68A 50%, #F59E0B 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 30px rgba(251,191,36,0.35))",
              }}>
              SITA RAM
            </h1>
            <div className="flex items-center justify-center gap-3">
              <div className="h-px w-10 bg-gradient-to-r from-transparent to-gold/40" />
              <p className="text-white/40 uppercase tracking-[0.4em] text-xs">Choose Your Path</p>
              <div className="h-px w-10 bg-gradient-to-l from-transparent to-gold/40" />
            </div>
          </motion.div>

          <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-4">
            <motion.div variants={item}>
              <Link href="/create-room" className="block w-full">
                <button className="w-full h-[72px] rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: "linear-gradient(135deg, rgba(30,58,138,0.6), rgba(37,99,235,0.3))", border: "1px solid rgba(59,130,246,0.3)", boxShadow: "0 0 30px rgba(37,99,235,0.1), inset 0 1px 0 rgba(255,255,255,0.05)" }}>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <div className="flex items-center justify-center gap-3 h-full">
                    <div className="h-9 w-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
                      <Plus className="h-5 w-5 text-blue-300" />
                    </div>
                    <div className="text-left">
                      <p className="font-heading font-bold text-white text-lg tracking-wide">Create Realm</p>
                      <p className="text-blue-300/60 text-xs">Start a new battle</p>
                    </div>
                  </div>
                </button>
              </Link>
            </motion.div>

            <motion.div variants={item}>
              <Link href="/join-room" className="block w-full">
                <button className="w-full h-[72px] rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: "linear-gradient(135deg, rgba(127,29,29,0.6), rgba(185,28,28,0.3))", border: "1px solid rgba(239,68,68,0.3)", boxShadow: "0 0 30px rgba(220,38,38,0.1), inset 0 1px 0 rgba(255,255,255,0.05)" }}>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <div className="flex items-center justify-center gap-3 h-full">
                    <div className="h-9 w-9 rounded-xl bg-red-500/20 border border-red-400/30 flex items-center justify-center">
                      <Swords className="h-5 w-5 text-red-300" />
                    </div>
                    <div className="text-left">
                      <p className="font-heading font-bold text-white text-lg tracking-wide">Join Battle</p>
                      <p className="text-red-300/60 text-xs">Enter an existing realm</p>
                    </div>
                  </div>
                </button>
              </Link>
            </motion.div>

            <motion.div variants={item} className="grid grid-cols-4 gap-3 mt-2">
              {[
                { href: "/profile", icon: Shield, label: "Profile", color: "text-blue-300", bg: "bg-blue-500/10", border: "border-blue-400/20" },
                { href: "/friends", icon: Users, label: "Allies", color: "text-gold", bg: "bg-gold/10", border: "border-gold/20" },
                { href: "/leaderboard", icon: Trophy, label: "Rankings", color: "text-yellow-300", bg: "bg-yellow-500/10", border: "border-yellow-400/20" },
                { href: "/settings", icon: Settings, label: "Settings", color: "text-white/40", bg: "bg-white/5", border: "border-white/10" },
              ].map(({ href, icon: Icon, label, color, bg, border }) => (
                <Link key={href} href={href} className="block">
                  <button className={`w-full h-20 rounded-2xl flex flex-col items-center justify-center gap-2 ${bg} border ${border} hover:scale-105 active:scale-95 transition-all duration-200`}
                    style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)" }}>
                    <Icon className={`h-5 w-5 ${color}`} />
                    <span className={`text-[10px] uppercase tracking-wider font-medium ${color}`}>{label}</span>
                  </button>
                </Link>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
