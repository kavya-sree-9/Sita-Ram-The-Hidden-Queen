import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getGetMatchResultQueryKey, getGetMatchStatsQueryKey, useGetMatchResult, useGetMatchStats } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { BookOpen, ChevronRight, Crown, Eye, Loader2, Search, Swords, Zap } from "lucide-react";
import { useLocation, useParams } from "wouter";

const BG =
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1920&q=80";

const TEAM_COLORS = {
  RAMA: { border: "rgba(37,99,235,0.4)", glow: "rgba(37,99,235,0.15)", badge: "bg-blue-600/20 text-blue-300 border-blue-500/30", text: "text-blue-400" },
  LANKA: { border: "rgba(220,38,38,0.4)", glow: "rgba(220,38,38,0.15)", badge: "bg-red-600/20 text-red-300 border-red-500/30", text: "text-red-400" },
};

function StatPill({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  if (value === 0) return null;
  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 border border-white/8 text-[10px]" title={label}>
      <span className="opacity-60">{icon}</span>
      <span className="font-bold text-white/80">{value}</span>
      <span className="text-white/30 hidden sm:inline">{label}</span>
    </div>
  );
}

export default function Result() {
  const { matchId } = useParams();
  const [, setLocation] = useLocation();

  const { data: result, isLoading: loadingResult } = useGetMatchResult(matchId!, {
    query: { queryKey: getGetMatchResultQueryKey(matchId!), enabled: !!matchId },
  });
  const { data: stats, isLoading: loadingStats } = useGetMatchStats(matchId!, {
    query: { queryKey: getGetMatchStatsQueryKey(matchId!), enabled: !!matchId },
  });

  if (loadingResult || !result) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#030610]">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const isRamaWin = result.winner === "RAMA";
  const winTeam = isRamaWin ? "RAMA" : "LANKA";
  const colors = TEAM_COLORS[winTeam];

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center pb-16 relative overflow-hidden"
      style={{
        background: `linear-gradient(to bottom, rgba(3,6,16,0.92) 0%, rgba(3,6,16,0.97) 100%)`,
      }}
    >
      <div
        className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
        style={{ backgroundImage: `url(${BG})` }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(circle at top, ${isRamaWin ? "rgba(37,99,235,0.25)" : "rgba(220,38,38,0.25)"} 0%, transparent 65%)` }}
      />

      {/* Winner banner */}
      <motion.div
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="text-center mt-12 mb-10 z-10 px-4"
      >
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        >
          <Crown
            className="h-16 w-16 mx-auto mb-5"
            style={{ color: isRamaWin ? "#60A5FA" : "#F87171", filter: `drop-shadow(0 0 20px ${isRamaWin ? "rgba(37,99,235,0.7)" : "rgba(220,38,38,0.7)"})` }}
          />
        </motion.div>
        <p className="text-[10px] uppercase tracking-[0.5em] text-white/30 mb-3">Match Concluded</p>
        <h1
          className="text-5xl md:text-7xl font-black font-heading"
          style={{
            color: isRamaWin ? "#93C5FD" : "#FCA5A5",
            textShadow: `0 0 40px ${isRamaWin ? "rgba(37,99,235,0.5)" : "rgba(220,38,38,0.5)"}`,
          }}
        >
          TEAM {result.winner} WINS
        </h1>
        <p className="text-white/30 text-sm mt-3">
          {isRamaWin ? "Sita has been found. Dharma prevails." : "Lanka's shadow endures. The search failed."}
        </p>
      </motion.div>

      <div className="w-full max-w-4xl z-10 px-4 space-y-6">
        {/* Battle Report — per-player stats */}
        {!loadingStats && stats && stats.players.length > 0 && (
          <motion.section
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.7 }}
          >
            <h2 className="text-[10px] uppercase tracking-[0.4em] text-white/30 mb-3 flex items-center gap-2">
              <Swords className="h-3 w-3" /> Battle Report
            </h2>
            <div className="grid gap-3">
              {stats.players
                .sort((a, b) => {
                  if (a.won !== b.won) return a.won ? -1 : 1;
                  const aScore = a.cluesPosted + a.powersUsed + a.investigationsDone + a.guessesMade;
                  const bScore = b.cluesPosted + b.powersUsed + b.investigationsDone + b.guessesMade;
                  return bScore - aScore;
                })
                .map((p, i) => {
                  const tc = TEAM_COLORS[p.team as "RAMA" | "LANKA"];
                  return (
                    <motion.div
                      key={p.userId}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.5 + i * 0.07 }}
                      className="flex items-center gap-3 p-3 rounded-2xl backdrop-blur-sm"
                      style={{
                        background: p.won ? `linear-gradient(90deg, ${tc.glow} 0%, rgba(255,255,255,0.03) 100%)` : "rgba(255,255,255,0.03)",
                        border: `1px solid ${p.won ? tc.border : "rgba(255,255,255,0.07)"}`,
                      }}
                    >
                      <div className="relative shrink-0">
                        <Avatar className="h-10 w-10 border-2" style={{ borderColor: p.won ? tc.border : "rgba(255,255,255,0.1)" }}>
                          <AvatarImage src={p.avatar || undefined} />
                          <AvatarFallback className="bg-white/5 text-xs font-heading">
                            {p.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {p.won && (
                          <div className="absolute -top-1 -right-1 text-[10px]">👑</div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-sm text-white/90 truncate">{p.username}</span>
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${tc.badge}`}>
                            {p.role}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <StatPill icon={<BookOpen className="h-2.5 w-2.5" />} value={p.cluesPosted} label="clues" />
                          <StatPill icon={<Zap className="h-2.5 w-2.5" />} value={p.powersUsed} label="powers" />
                          <StatPill icon={<Search className="h-2.5 w-2.5" />} value={p.investigationsDone} label="probes" />
                          <StatPill icon={<Eye className="h-2.5 w-2.5" />} value={p.guessesMade} label="guesses" />
                          {p.cluesPosted === 0 && p.powersUsed === 0 && p.investigationsDone === 0 && p.guessesMade === 0 && (
                            <span className="text-[10px] text-white/20 italic">No actions taken</span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className={`text-[9px] font-bold uppercase tracking-wider ${p.won ? tc.text : "text-white/25"}`}>
                          {p.won ? "Victory" : "Defeated"}
                        </div>
                        <div className="text-[8px] text-white/20 mt-0.5">{p.team}</div>
                      </div>
                    </motion.div>
                  );
                })}
            </div>
          </motion.section>
        )}

        {/* Role reveal table */}
        <motion.section
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.7 }}
        >
          <h2 className="text-[10px] uppercase tracking-[0.4em] text-white/30 mb-3">Role Reveal</h2>
          <div className="rounded-2xl overflow-hidden border border-white/8 backdrop-blur-sm">
            <div className="grid grid-cols-3 px-4 py-2.5 bg-black/50 border-b border-white/8 text-[10px] uppercase tracking-widest text-white/30 font-bold">
              <div>Warrior</div>
              <div>Role</div>
              <div className="text-right">Team</div>
            </div>
            <div className="divide-y divide-white/5">
              {result.roles.map((r, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 + i * 0.05 }}
                  className="grid grid-cols-3 px-4 py-3 items-center hover:bg-white/3 transition-colors"
                >
                  <div className="font-medium text-white/80 text-sm truncate">{r.username}</div>
                  <div className="font-heading text-sm text-white/70">{r.role}</div>
                  <div className={`text-right text-[10px] font-bold uppercase tracking-wider ${r.team === "RAMA" ? "text-blue-400" : "text-red-400"}`}>
                    {r.team}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="flex justify-center pt-4"
        >
          <Button
            onClick={() => setLocation("/home")}
            className="h-12 px-10 text-base font-heading tracking-wider bg-gold hover:bg-gold/80 text-background font-bold"
          >
            Return to Realm <ChevronRight className="ml-2 h-5 w-5" />
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
