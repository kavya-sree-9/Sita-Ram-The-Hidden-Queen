import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { UserPlus, Users, Check, X, ChevronLeft, Send, UserCheck, Clock, Swords } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

const BG = "https://images.unsplash.com/photo-1567591370845-77f3c9d71fbb?auto=format&fit=crop&w=1920&q=80";

interface FriendEntry {
  requestId: string;
  userId: string;
  username: string;
  avatar: string | null;
}
interface FriendsData {
  friends: FriendEntry[];
  pendingReceived: FriendEntry[];
  pendingSent: FriendEntry[];
}

export default function Friends() {
  const [, setLocation] = useLocation();
  const { token } = useAuth();
  const { socket } = useSocket();
  const { toast } = useToast();
  const [data, setData] = useState<FriendsData>({ friends: [], pendingReceived: [], pendingSent: [] });
  const [searchUsername, setSearchUsername] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [inviteCode, setInviteCode] = useState<Record<string, string>>({});

  const fetchFriends = useCallback(async () => {
    if (!token) return;
    const res = await fetch("/api/friends", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setData(await res.json());
  }, [token]);

  useEffect(() => { fetchFriends(); }, [fetchFriends]);

  async function sendRequest() {
    if (!searchUsername.trim() || !token) return;
    setIsSending(true);
    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username: searchUsername.trim() }),
      });
      const body = await res.json();
      if (res.ok) {
        toast({ title: "✨ Friend request sent!" });
        setSearchUsername("");
        fetchFriends();
      } else {
        toast({ variant: "destructive", title: body.error || "Failed to send request" });
      }
    } finally {
      setIsSending(false);
    }
  }

  async function respond(requestId: string, action: "accept" | "reject") {
    if (!token) return;
    await fetch(`/api/friends/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action }),
    });
    fetchFriends();
  }

  async function removeFriend(requestId: string) {
    if (!token) return;
    await fetch(`/api/friends/${requestId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchFriends();
  }

  function inviteToRoom(friend: FriendEntry) {
    const code = inviteCode[friend.userId]?.trim().toUpperCase();
    if (!code || !socket || !token) {
      toast({ variant: "destructive", title: "Enter a room code first" });
      return;
    }
    socket.emit("friendInvite", { toUserId: friend.userId, roomCode: code, token });
    toast({ title: `⚔️ Battle invite sent to ${friend.username}!` });
    setInviteCode((prev) => ({ ...prev, [friend.userId]: "" }));
  }

  return (
    <div className="min-h-screen w-full relative overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center scale-105"
        style={{ backgroundImage: `url(${BG})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-[#070b18]/92 via-[#0a1020]/85 to-[#070b18]/95" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 space-y-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setLocation("/home")}
            className="text-muted-foreground hover:text-white gap-1">
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div>
            <h1 className="text-3xl font-heading font-black text-gold drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]">
              Allies & Warriors
            </h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Friends System</p>
          </div>
        </motion.div>

        {/* Add Ally */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-black/50 backdrop-blur-xl border border-gold/20 shadow-[0_0_30px_rgba(251,191,36,0.08)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading text-primary-foreground flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-gold" /> Add Ally by Username
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <Input
                  placeholder="Enter warrior's username..."
                  value={searchUsername}
                  onChange={(e) => setSearchUsername(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendRequest()}
                  className="bg-white/5 border-white/10 focus-visible:ring-gold placeholder:text-muted-foreground/50"
                />
                <Button onClick={sendRequest} disabled={isSending || !searchUsername.trim()}
                  className="bg-gold/15 border border-gold/40 hover:bg-gold/25 text-gold px-4 shrink-0">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending received */}
        <AnimatePresence>
          {data.pendingReceived.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.15 }}>
              <Card className="bg-black/50 backdrop-blur-xl border border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.06)]">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-heading text-primary-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4 text-yellow-400" />
                    Incoming Requests
                    <span className="ml-auto text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full border border-yellow-500/30">
                      {data.pendingReceived.length}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.pendingReceived.map((req) => (
                    <motion.div key={req.requestId}
                      initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-yellow-500/15">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border-2 border-yellow-500/40 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                          <AvatarImage src={req.avatar || undefined} />
                          <AvatarFallback className="bg-yellow-500/10 text-yellow-400 font-heading text-sm">
                            {req.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-primary-foreground">{req.username}</p>
                          <p className="text-xs text-muted-foreground">wants to be your ally</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => respond(req.requestId, "accept")}
                          className="bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/40 text-emerald-400 h-8 w-8 p-0">
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button size="sm" onClick={() => respond(req.requestId, "reject")}
                          variant="ghost" className="text-red-400 hover:bg-red-500/10 h-8 w-8 p-0">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Friends list */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-black/50 backdrop-blur-xl border border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading text-primary-foreground flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-400" />
                Your Allies
                <span className="ml-auto text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
                  {data.friends.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.friends.length === 0 ? (
                <div className="text-center py-10">
                  <Users className="h-14 w-14 mx-auto text-muted-foreground/20 mb-3" />
                  <p className="text-muted-foreground text-sm">No allies yet.</p>
                  <p className="text-muted-foreground/60 text-xs mt-1">Send a friend request to start building your army.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.friends.map((f) => (
                    <motion.div key={f.requestId}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 p-3 rounded-xl border border-primary/15 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border-2 border-primary/40 shadow-[0_0_10px_rgba(37,99,235,0.2)]">
                            <AvatarImage src={f.avatar || undefined} />
                            <AvatarFallback className="bg-primary/15 text-blue-300 font-heading text-sm">
                              {f.username.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <p className="font-semibold text-primary-foreground">{f.username}</p>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => removeFriend(f.requestId)}
                          className="text-muted-foreground hover:text-red-400 h-7 w-7 p-0">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Room code..."
                          value={inviteCode[f.userId] || ""}
                          onChange={(e) => setInviteCode((prev) => ({ ...prev, [f.userId]: e.target.value.toUpperCase() }))}
                          className="bg-white/5 border-white/10 h-8 text-sm focus-visible:ring-gold font-mono"
                          maxLength={8}
                        />
                        <Button size="sm" onClick={() => inviteToRoom(f)}
                          disabled={!inviteCode[f.userId]?.trim()}
                          className="bg-gold/10 border border-gold/30 hover:bg-gold/20 text-gold h-8 px-3 shrink-0 text-xs gap-1">
                          <Swords className="h-3 w-3" /> Invite
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Sent requests */}
        {data.pendingSent.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card className="bg-black/30 backdrop-blur-xl border border-white/8">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-heading text-muted-foreground flex items-center gap-2">
                  Sent Requests ({data.pendingSent.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.pendingSent.map((req) => (
                  <div key={req.requestId} className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-white/3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-white/10 text-xs font-heading">
                          {req.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-muted-foreground text-sm">{req.username}</span>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => removeFriend(req.requestId)}
                      className="text-xs text-muted-foreground hover:text-red-400 h-7">
                      Cancel
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
