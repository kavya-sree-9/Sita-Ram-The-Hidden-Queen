import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { Loader2, Users, Crown, ChevronLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useGetRoom, useGetRoomPlayers } from "@workspace/api-client-react";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Lobby() {
  const { code } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  const [players, setPlayers] = useState<any[]>([]);

  const { data: room, isLoading: isLoadingRoom } = useGetRoom(code!, {
    query: { enabled: !!code },
  });

  const { data: initialPlayers, isLoading: isLoadingPlayers } = useGetRoomPlayers(code!, {
    query: { enabled: !!code },
  });

  useEffect(() => {
    if (initialPlayers) {
      setPlayers(initialPlayers);
    }
  }, [initialPlayers]);

  useEffect(() => {
    if (!socket || !isConnected || !code || !user) return;

    socket.emit("joinRoom", code, user.id);

    socket.on("playerJoined", (data) => {
      setPlayers(data.players || []);
    });

    socket.on("matchStart", (data) => {
      setLocation(`/role/${data.matchId}`);
    });

    return () => {
      socket.off("playerJoined");
      socket.off("matchStart");
    };
  }, [socket, isConnected, code, user, setLocation]);

  if (isLoadingRoom || isLoadingPlayers) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center">
        <h2 className="text-2xl font-heading text-destructive mb-4">Realm not found</h2>
        <Button onClick={() => setLocation("/home")} variant="outline">Return</Button>
      </div>
    );
  }

  const isFull = players.length >= room.maxPlayers;

  return (
    <div className="min-h-screen w-full p-6 max-w-4xl mx-auto flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <Button
          variant="ghost"
          onClick={() => setLocation("/home")}
          className="text-muted-foreground hover:text-white"
        >
          <ChevronLeft className="mr-2 h-4 w-4" /> Leave
        </Button>
        <div className="text-right">
          <h1 className="text-2xl font-heading text-gold">{room.roomName}</h1>
          <p className="text-sm text-muted-foreground uppercase tracking-widest font-mono mt-1">Code: <span className="text-white font-bold">{room.roomCode}</span></p>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <Card className="bg-card/60 backdrop-blur border-primary/20 h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-white/5">
              <CardTitle className="text-xl font-heading text-primary-foreground flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Warriors Gathered
              </CardTitle>
              <span className="text-gold font-bold font-mono">
                {players.length} / {room.maxPlayers}
              </span>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {players.map((p) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={p.userId}
                    className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10"
                  >
                    <Avatar className="h-10 w-10 border border-primary/50">
                      <AvatarImage src={p.avatar || undefined} />
                      <AvatarFallback className="bg-primary/20 text-xs font-heading">
                        {p.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-primary-foreground">{p.username}</span>
                  </motion.div>
                ))}
                {Array.from({ length: Math.max(0, room.maxPlayers - players.length) }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="flex items-center gap-3 bg-black/20 p-3 rounded-lg border border-dashed border-white/5 opacity-50"
                  >
                    <div className="h-10 w-10 rounded-full bg-white/5" />
                    <span className="text-sm text-muted-foreground italic">Awaiting warrior...</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card className="bg-card/60 backdrop-blur border-gold/20 flex-1 flex flex-col items-center justify-center p-6 text-center">
            {isFull ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="space-y-4"
              >
                <Crown className="h-16 w-16 text-gold mx-auto drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]" />
                <h3 className="text-2xl font-heading text-gold">Realm is Full</h3>
                <p className="text-muted-foreground text-sm uppercase tracking-wider animate-pulse">Match Starting...</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                <Loader2 className="h-12 w-12 text-primary mx-auto animate-spin opacity-50" />
                <h3 className="text-xl font-heading text-primary-foreground">Gathering Souls</h3>
                <p className="text-muted-foreground text-sm">Need {room.maxPlayers - players.length} more warriors</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
