import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import { Loader2, Crown, ChevronRight } from "lucide-react";
import { useGetMatchResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Result() {
  const { matchId } = useParams();
  const [, setLocation] = useLocation();

  const { data: result, isLoading } = useGetMatchResult(matchId!, {
    query: { enabled: !!matchId },
  });

  if (isLoading || !result) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const isRamaWin = result.winner === "RAMA";

  return (
    <div className="min-h-screen w-full flex flex-col items-center p-6 bg-background relative overflow-hidden">
      <div className={`absolute inset-0 opacity-20 pointer-events-none ${isRamaWin ? 'bg-[radial-gradient(circle_at_top,rgba(37,99,235,0.4)_0%,transparent_70%)]' : 'bg-[radial-gradient(circle_at_top,rgba(220,38,38,0.4)_0%,transparent_70%)]'}`} />
      
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1 }}
        className="text-center mt-12 mb-16 z-10"
      >
        <Crown className={`h-20 w-20 mx-auto mb-6 ${isRamaWin ? 'text-rama' : 'text-lanka'}`} />
        <h1 className="text-sm uppercase tracking-[0.5em] text-muted-foreground mb-4">Match Concluded</h1>
        <h2 className={`text-6xl md:text-8xl font-black font-heading drop-shadow-lg ${isRamaWin ? 'text-rama' : 'text-lanka'}`}>
          TEAM {result.winner} WINS
        </h2>
      </motion.div>

      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
        className="w-full max-w-3xl z-10"
      >
        <Card className="bg-card/80 backdrop-blur border-white/10 overflow-hidden">
          <div className="grid grid-cols-3 p-4 bg-black/40 border-b border-white/10 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <div>Warrior</div>
            <div>Role</div>
            <div className="text-right">Team</div>
          </div>
          <CardContent className="p-0">
            <div className="divide-y divide-white/5">
              {result.roles.map((r, i) => (
                <div key={i} className="grid grid-cols-3 p-4 items-center hover:bg-white/5 transition-colors">
                  <div className="font-semibold text-primary-foreground">{r.username}</div>
                  <div className="font-heading">{r.role}</div>
                  <div className={`text-right font-bold text-xs uppercase tracking-wider ${r.team === 'RAMA' ? 'text-rama' : 'text-lanka'}`}>
                    {r.team}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center mt-12">
          <Button 
            onClick={() => setLocation("/home")}
            className="h-14 px-8 text-lg font-heading tracking-wider bg-gold hover:bg-gold/80 text-background"
          >
            Return to Realm <ChevronRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
