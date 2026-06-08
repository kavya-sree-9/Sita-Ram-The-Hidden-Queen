import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { useToast } from "@/hooks/use-toast";
import { getGetRoomPlayersQueryKey, getGetRoomQueryKey, useGetRoom, useGetRoomPlayers } from "@workspace/api-client-react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Crown, Loader2, Send, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";

const BG = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1920&q=80";

interface FriendEntry { requestId: string; userId: string; username: string; avatar: string | null; }

export default function Lobby() {
  const { code } = useParams();
  const [, setLocation] = useLocation();
  const { user, token } = useAuth();
  const { socket, isConnected } = useSocket();
  const { toast } = useToast();

  const [players, setPlayers] = useState<any[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);

  const { data: room, isLoading: isLoadingRoom } = useGetRoom(code!, { query: { queryKey: getGetRoomQueryKey(code!), enabled: !!code } });
  const { data: initialPlayers, isLoading: isLoadingPlayers } = useGetRoomPlayers(code!, { query: { queryKey: getGetRoomPlayersQueryKey(code!), enabled: !!code } });

  useEffect(() => {
    if (initialPlayers) setPlayers(initialPlayers);
  }, [initialPlayers]);

  useEffect(() => {
    if (!token) return;
    fetch("/api/friends", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setFriends(d.friends || []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!socket || !isConnected || !code || !user) return;
    socket.emit("joinRoom", { roomCode: code, token });

    socket.on("playerJoined", (data) => setPlayers(data.players || []));
    socket.on("matchStart", (data) => setLocation(`/role/${data.matchId}`));

    return () => {
      socket.off("playerJoined");
      socket.off("matchStart");
    };
  }, [socket, isConnected, code, user, token, setLocation]);

  function inviteFriend(friend: FriendEntry) {
    if (!socket || !token || !code) return;
    socket.emit("friendInvite", { toUserId: friend.userId, roomCode: code, token });
    toast({ title: `⚔️ Invite sent to ${friend.username}!` });
  }

  if (isLoadingRoom || isLoadingPlayers) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background">
        <h2 className="text-2xl font-heading text-destructive mb-4">Realm not found</h2>
        <Button onClick={() => setLocation("/home")} variant="outline">Return</Button>
      </div>
    );
  }

  const isFull = players.length >= room.maxPlayers;

  return (
    <div className="min-h-screen w-full relative overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${BG})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050810]/92 via-[#050810]/85 to-[#050810]/96" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 flex flex-col min-h-screen">
        <div className="flex items-center justify-between mb-8">
          <Button variant="ghost" onClick={() => setLocation("/home")}
            className="text-white/40 hover:text-white gap-1">
            <ChevronLeft className="h-4 w-4" /> Leave
          </Button>
          <div className="text-right">
            <h1 className="text-2xl font-heading font-bold text-gold drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]">
              {room.roomName}
            </h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mt-1">
              Code: <span className="text-white font-bold tracking-widest">{room.roomCode}</span>
            </p>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2">
            <Card className="bg-black/50 backdrop-blur-xl border border-white/8 h-full shadow-[0_0_40px_rgba(0,0,0,0.4)]">
              <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-white/5">
                <CardTitle className="text-base font-heading text-primary-foreground flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-400" /> Warriors Gathered
                </CardTitle>
                <div className="flex items-center gap-3">
                  {friends.length > 0 && (
                    <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="h-7 px-3 bg-gold/10 border border-gold/30 hover:bg-gold/20 text-gold text-xs gap-1">
                          <UserPlus className="h-3 w-3" /> Invite Ally
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-[#0d1526] border border-white/10 max-w-sm">
                        <DialogHeader>
                          <DialogTitle className="font-heading text-gold">Invite an Ally</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2 mt-2">
                          {friends.map((f) => (
                            <div key={f.requestId} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/8">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 border border-primary/30">
                                  <AvatarImage src={f.avatar || undefined} />
                                  <AvatarFallback className="bg-primary/15 text-sm font-heading">
                                    {f.username.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium text-primary-foreground text-sm">{f.username}</span>
                              </div>
                              <Button size="sm" onClick={() => { inviteFriend(f); setInviteOpen(false); }}
                                className="h-7 px-3 bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/40 text-blue-300 text-xs gap-1">
                                <Send className="h-3 w-3" /> Invite
                              </Button>
                            </div>
                          ))}
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                  <span className="text-gold font-bold font-mono text-sm">
                    {players.length} / {room.maxPlayers}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <AnimatePresence>
                    {players.map((p) => (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        key={p.userId}
                        className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/8"
                      >
                        <Avatar className="h-9 w-9 border border-primary/30 shadow-[0_0_8px_rgba(37,99,235,0.15)]">
                          <AvatarImage src={p.avatar || undefined} />
                          <AvatarFallback className="bg-primary/15 text-xs font-heading">
                            {p.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-primary-foreground text-sm">{p.username}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {Array.from({ length: Math.max(0, room.maxPlayers - players.length) }).map((_, i) => (
                    <div key={`empty-${i}`}
                      className="flex items-center gap-3 bg-black/20 p-3 rounded-xl border border-dashed border-white/5 opacity-40">
                      <div className="h-9 w-9 rounded-full bg-white/5" />
                      <span className="text-xs text-muted-foreground italic">Awaiting warrior...</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card className="bg-black/50 backdrop-blur-xl border flex-1 flex flex-col items-center justify-center p-6 text-center"
              style={{ borderColor: isFull ? "rgba(251,191,36,0.3)" : "rgba(255,255,255,0.06)", boxShadow: isFull ? "0 0 30px rgba(251,191,36,0.08)" : "none" }}>
              {isFull ? (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4">
                  <Crown className="h-16 w-16 text-gold mx-auto drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]" />
                  <h3 className="text-xl font-heading text-gold font-bold">Realm is Full</h3>
                  <p className="text-muted-foreground text-xs uppercase tracking-widest animate-pulse">Match Starting...</p>
                </motion.div>
              ) : (
                <div className="space-y-5">
                  <div className="relative h-14 w-14 mx-auto">
                    <Loader2 className="h-14 w-14 text-primary/30 animate-spin absolute inset-0" />
                    <Loader2 className="h-10 w-10 text-primary/60 animate-spin absolute top-2 left-2" style={{ animationDirection: "reverse", animationDuration: "1.5s" }} />
                  </div>
                  <h3 className="text-base font-heading text-primary-foreground font-semibold">Gathering Souls</h3>
                  <p className="text-muted-foreground text-xs">
                    Need <span className="text-gold font-bold">{room.maxPlayers - players.length}</span> more warriors
                  </p>
                  {user?.id === room.hostId && players.length >= 1 && (
                    <Button
                      onClick={() => socket?.emit("forceStart", { roomCode: code, token })}
                      className="w-full h-10 font-heading font-bold text-sm bg-gold/15 hover:bg-gold/30 text-gold border border-gold/30"
                    >
                      ⚔️ Force Start Game
                    </Button>
                  )}
                </div>
              )}
            </Card>

            <Card className="bg-black/40 backdrop-blur-xl border border-white/5 p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">Share Room Code</p>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <p className="font-mono text-2xl font-black text-gold tracking-widest drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]">
                  {room.roomCode}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
