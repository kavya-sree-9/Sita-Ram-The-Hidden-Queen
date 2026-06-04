import { useLocation } from "wouter";
import { ChevronLeft, Trophy, Crown, Skull, Activity } from "lucide-react";
import { useGetProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

export default function Profile() {
  const [, setLocation] = useLocation();
  const { data: profile, isLoading } = useGetProfile();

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
        <h1 className="text-3xl font-heading text-gold mx-auto pr-10">Warrior Profile</h1>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-48 w-full bg-card/50" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-32 bg-card/50" />
            <Skeleton className="h-32 bg-card/50" />
          </div>
        </div>
      ) : profile ? (
        <div className="space-y-6">
          <Card className="bg-card/60 backdrop-blur border-gold/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gold/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
            <CardContent className="p-8 flex flex-col md:flex-row items-center gap-8">
              <Avatar className="h-32 w-32 border-4 border-gold/50 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
                <AvatarImage src={profile.avatar || undefined} />
                <AvatarFallback className="bg-primary/20 text-4xl font-heading text-gold">
                  {profile.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="text-center md:text-left">
                <h2 className="text-4xl font-heading text-primary-foreground mb-2">{profile.username}</h2>
                <p className="text-muted-foreground uppercase tracking-[0.2em] text-sm flex items-center justify-center md:justify-start gap-2">
                  <Activity className="h-4 w-4 text-gold" />
                  Mortal Soul
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-card/40 border-primary/20 bg-rama-glow">
              <CardContent className="p-6 text-center flex flex-col items-center">
                <Trophy className="h-10 w-10 text-rama mb-4" />
                <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Battles Fought</p>
                <p className="text-4xl font-bold font-heading text-primary-foreground">{profile.matchesPlayed}</p>
              </CardContent>
            </Card>

            <Card className="bg-card/40 border-gold/20 bg-divine-glow">
              <CardContent className="p-6 text-center flex flex-col items-center">
                <Crown className="h-10 w-10 text-gold mb-4" />
                <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Victories</p>
                <p className="text-4xl font-bold font-heading text-primary-foreground">{profile.matchesWon}</p>
              </CardContent>
            </Card>

            <Card className="bg-card/40 border-destructive/20 bg-lanka-glow">
              <CardContent className="p-6 text-center flex flex-col items-center">
                <Skull className="h-10 w-10 text-lanka mb-4" />
                <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Win Rate</p>
                <p className="text-4xl font-bold font-heading text-primary-foreground">
                  {profile.matchesPlayed > 0 
                    ? Math.round((profile.matchesWon / profile.matchesPlayed) * 100) 
                    : 0}%
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          Profile data lost to the void.
        </div>
      )}
    </div>
  );
}
