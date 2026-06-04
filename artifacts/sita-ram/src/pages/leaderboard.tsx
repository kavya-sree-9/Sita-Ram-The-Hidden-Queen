import { useLocation } from "wouter";
import { ChevronLeft, Trophy, Medal } from "lucide-react";
import { useGetLeaderboard } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

export default function Leaderboard() {
  const [, setLocation] = useLocation();
  const { data: leaderboard, isLoading } = useGetLeaderboard();

  return (
    <div className="min-h-screen w-full p-6 max-w-4xl mx-auto">
      <div className="flex items-center mb-8">
        <Button
          variant="ghost"
          onClick={() => setLocation("/home")}
          className="text-muted-foreground hover:text-white"
        >
          <ChevronLeft className="mr-2 h-4 w-4" /> Return
        </Button>
        <div className="mx-auto pr-24 flex items-center gap-3">
          <Trophy className="h-8 w-8 text-gold" />
          <h1 className="text-3xl font-heading text-gold">Hall of Legends</h1>
        </div>
      </div>

      <Card className="bg-card/60 backdrop-blur border-gold/20 shadow-[0_0_30px_rgba(251,191,36,0.05)]">
        <CardContent className="p-0">
          <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 p-4 border-b border-white/10 text-xs font-bold uppercase tracking-widest text-muted-foreground bg-black/40">
            <div className="w-12 text-center">Rank</div>
            <div>Warrior</div>
            <div className="w-24 text-center">Victories</div>
            <div className="w-24 text-center hidden md:block">Win Rate</div>
          </div>

          {isLoading ? (
            <div className="p-4 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full bg-white/5" />
              ))}
            </div>
          ) : leaderboard && leaderboard.length > 0 ? (
            <div className="divide-y divide-white/5">
              {leaderboard.map((entry, idx) => (
                <div 
                  key={entry.userId} 
                  className={`grid grid-cols-[auto_1fr_auto_auto] gap-4 p-4 items-center transition-colors hover:bg-white/5 ${
                    idx === 0 ? 'bg-gold/10' : idx === 1 ? 'bg-zinc-300/10' : idx === 2 ? 'bg-amber-700/10' : ''
                  }`}
                >
                  <div className="w-12 flex justify-center items-center">
                    {idx === 0 ? <Medal className="h-6 w-6 text-gold drop-shadow-[0_0_5px_rgba(251,191,36,0.8)]" /> : 
                     idx === 1 ? <Medal className="h-6 w-6 text-zinc-300" /> :
                     idx === 2 ? <Medal className="h-6 w-6 text-amber-700" /> : 
                     <span className="text-lg font-bold font-heading text-muted-foreground">{idx + 1}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Avatar className={`h-10 w-10 border ${idx === 0 ? 'border-gold shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'border-transparent'}`}>
                      <AvatarImage src={entry.avatar || undefined} />
                      <AvatarFallback className="bg-primary/20 text-xs font-heading">
                        {entry.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className={`font-semibold ${idx === 0 ? 'text-gold' : 'text-primary-foreground'}`}>
                      {entry.username}
                    </span>
                  </div>
                  <div className="w-24 text-center font-bold font-heading text-lg">
                    {entry.matchesWon}
                  </div>
                  <div className="w-24 text-center text-sm text-muted-foreground hidden md:block">
                    {entry.matchesPlayed > 0 ? Math.round((entry.matchesWon / entry.matchesPlayed) * 100) : 0}%
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              No legends have been written yet.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
