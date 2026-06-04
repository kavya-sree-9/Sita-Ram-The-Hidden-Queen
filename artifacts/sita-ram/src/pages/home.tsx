import { Link } from "wouter";
import { motion } from "framer-motion";
import { Swords, Plus, Shield, Settings, Trophy, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen w-full p-6 md:p-12 relative overflow-hidden flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto flex justify-between items-center mb-16 z-10">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border-2 border-gold shadow-[0_0_15px_rgba(251,191,36,0.3)]">
            <AvatarImage src={user?.avatar || undefined} />
            <AvatarFallback className="bg-primary text-xl font-heading text-primary-foreground">
              {user?.username?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-2xl font-bold font-heading text-primary-foreground drop-shadow-md">
              {user?.username}
            </h2>
            <p className="text-gold text-sm uppercase tracking-wider">Mortal Warrior</p>
          </div>
        </div>

        <Button variant="ghost" size="icon" onClick={logout} className="text-muted-foreground hover:text-white border-transparent hover:bg-white/10">
          <LogOut className="h-5 w-5" />
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg z-10 flex flex-col gap-6 mt-10"
      >
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black font-heading text-gold drop-shadow-[0_0_10px_rgba(251,191,36,0.5)] mb-2">
            SITA RAM
          </h1>
          <p className="text-muted-foreground uppercase tracking-[0.3em]">Choose Your Path</p>
        </div>

        <Link href="/create-room" className="w-full">
          <Button className="w-full h-20 text-xl font-heading tracking-wide bg-primary/20 border border-primary/50 hover:bg-primary/40 hover:border-primary text-primary-foreground transition-all duration-300 relative group overflow-hidden bg-rama-glow">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
            <Plus className="h-6 w-6 mr-3 text-gold" />
            Create Realm
          </Button>
        </Link>

        <Link href="/join-room" className="w-full">
          <Button className="w-full h-20 text-xl font-heading tracking-wide bg-destructive/20 border border-destructive/50 hover:bg-destructive/40 hover:border-destructive text-primary-foreground transition-all duration-300 relative group overflow-hidden bg-lanka-glow">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
            <Swords className="h-6 w-6 mr-3 text-gold" />
            Join Battle
          </Button>
        </Link>

        <div className="grid grid-cols-3 gap-4 mt-8">
          <Link href="/profile" className="w-full">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 border-primary/30 hover:border-gold hover:bg-white/5 text-muted-foreground hover:text-white">
              <Shield className="h-6 w-6" />
              <span className="text-xs uppercase tracking-wider">Profile</span>
            </Button>
          </Link>
          <Link href="/leaderboard" className="w-full">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 border-primary/30 hover:border-gold hover:bg-white/5 text-muted-foreground hover:text-white">
              <Trophy className="h-6 w-6" />
              <span className="text-xs uppercase tracking-wider">Rankings</span>
            </Button>
          </Link>
          <Link href="/settings" className="w-full">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 border-primary/30 hover:border-gold hover:bg-white/5 text-muted-foreground hover:text-white">
              <Settings className="h-6 w-6" />
              <span className="text-xs uppercase tracking-wider">Settings</span>
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
